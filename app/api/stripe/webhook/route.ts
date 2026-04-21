import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

// ─── Stripe client ────────────────────────────────────────────────────────────
// @ts-ignore
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16' as any,
});

// ─── Supabase admin — service_role, bypasses RLS ─────────────────────────────
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!;

// ─── Plan → credit mapping (§4 of final_plan_for_subscription_plan.md) ───────
const PLAN_MAP: Record<string, { name: string; credits: number }> = {
  [process.env.STRIPE_PRICE_STARTER  || '']: { name: 'starter',  credits: 250  }, // $4.99/mo
  [process.env.STRIPE_PRICE_PRO      || '']: { name: 'pro',      credits: 550  }, // $9.99/mo — includes Volume Bonus
  [process.env.STRIPE_PRICE_AGENCY   || '']: { name: 'agency',   credits: 1200 }, // $19.99/mo — includes Heavy Bonus
  [process.env.STRIPE_PRICE_ULTIMATE || '']: { name: 'ultimate', credits: 2600 }, // $39.99/mo
  [process.env.STRIPE_PRICE_STARTER_ANNUAL  || '']: { name: 'starter',  credits: 3000  }, // $47.90/yr
  [process.env.STRIPE_PRICE_PRO_ANNUAL      || '']: { name: 'pro',      credits: 6600  }, // $95.90/yr
  [process.env.STRIPE_PRICE_AGENCY_ANNUAL   || '']: { name: 'agency',   credits: 14400 }, // $191.90/yr
  [process.env.STRIPE_PRICE_ULTIMATE_ANNUAL || '']: { name: 'ultimate', credits: 31200 }, // $383.90/yr
};

// ─── Add-on → credit mapping (§9.3) ──────────────────────────────────────────
const ADDON_MAP: Record<string, number> = {
  [process.env.STRIPE_PRICE_ADDON_100 || '']: 100,
  [process.env.STRIPE_PRICE_ADDON_250 || '']: 250,
  [process.env.STRIPE_PRICE_ADDON_500 || '']: 500,
};

/**
 * Resolve plan details from Stripe price ID.
 * Returns null if the price ID is not recognised — never silently defaults.
 */
function getPlanDetails(priceId: string): { name: string; credits: number } | null {
  return PLAN_MAP[priceId] ?? null;
}

// ─── Idempotency helpers ──────────────────────────────────────────────────────
async function isEventAlreadyProcessed(eventId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('processed_webhook_events')
    .select('stripe_event_id')
    .eq('stripe_event_id', eventId)
    .maybeSingle();          // maybeSingle() doesn't error on 0 rows
  if (error) {
    console.error('[Webhook] Idempotency check error:', error.message);
    return false;            // Safe default: let the event be processed
  }
  return data !== null;
}

async function markEventProcessed(eventId: string, eventType: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from('processed_webhook_events')
    .insert({ stripe_event_id: eventId, event_type: eventType });
  if (error) {
    // This may happen on a race (second request for same event_id hitting just after the first)
    // That is fine — the primary event was already processed.
    console.warn('[Webhook] markEventProcessed insert error (may be a benign race):', error.message);
  }
}

// ─── Audit-log helper ─────────────────────────────────────────────────────────
async function writeAuditLog(
  userId: string | null,
  action: string,
  metadata: Record<string, unknown>
): Promise<void> {
  try {
    await supabaseAdmin.from('audit_log').insert({ user_id: userId, action, metadata });
  } catch (e) {
    // Audit log failure must never crash the webhook handler
    console.error('[Webhook] Audit log write failed:', e);
  }
}

// ─── Lookup user_id from Stripe customer_id ───────────────────────────────────
async function getUserIdByCustomer(customerId: string): Promise<string | null> {
  const { data } = await supabaseAdmin
    .from('user_subscriptions')
    .select('user_id')
    .eq('stripe_customer_id', customerId)
    .maybeSingle();
  return data?.user_id ?? null;
}

// ═════════════════════════════════════════════════════════════════════════════
// POST /api/stripe/webhook
// ═════════════════════════════════════════════════════════════════════════════
export async function POST(req: Request) {
  // ── 0. Read raw body BEFORE any parsing (required for Stripe signature) ──
  const body      = await req.text();
  const signature = req.headers.get('stripe-signature');

  if (!signature) {
    console.error('[Stripe Webhook] Missing stripe-signature header');
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  if (!endpointSecret) {
    console.error('[Stripe Webhook] STRIPE_WEBHOOK_SECRET is not set');
    return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
  }

  // ── 1. Verify webhook signature (prevents forged requests) ───────────────
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, endpointSecret);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.error('[Stripe Webhook] Signature verification failed:', msg);
    return NextResponse.json({ error: `Webhook Error: ${msg}` }, { status: 400 });
  }

  // ── 2. Idempotency guard — skip already-processed events ─────────────────
  if (await isEventAlreadyProcessed(event.id)) {
    console.log(`[Stripe Webhook] Skipping duplicate event: ${event.id} (${event.type})`);
    return NextResponse.json({ received: true, skipped: true });
  }

  console.log(`[Stripe Webhook] Processing event: ${event.id} (${event.type})`);

  // ── 3. Dispatch ──────────────────────────────────────────────────────────
  try {
    switch (event.type) {

      // ── checkout.session.completed ─────────────────────────────────────
      // Subscription mode: set subscription record + grant initial credits.
      // Payment mode (addon): grant addon credits.
      case 'checkout.session.completed': {
        const session     = event.data.object as Stripe.Checkout.Session;
        const customerId  = session.customer as string;

        if (session.mode === 'subscription' && session.subscription) {
          const subscriptionId = session.subscription as string;
          // Prefer metadata (explicit), fall back to client_reference_id
          const supabaseUserId = (session.metadata?.supabase_user_id as string)
            || (session.client_reference_id as string)
            || null;

          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          const priceId      = subscription.items.data[0].price.id;
          const plan         = getPlanDetails(priceId);

          if (!plan) {
            console.error(`[Webhook] checkout.session.completed: Unknown price ID: ${priceId}`);
            break;
          }

          // Atomically set the full subscription record in one update
          const { error: updateErr } = await supabaseAdmin
            .from('user_subscriptions')
            .update({
              stripe_subscription_id: subscription.id,
              stripe_price_id:        priceId,
              plan:                   plan.name,
              status:                 subscription.status,
              credits_used:           0,
              credits_limit:          plan.credits,
              current_period_start:   new Date((subscription as any).current_period_start * 1000).toISOString(),
              current_period_end:     new Date((subscription as any).current_period_end   * 1000).toISOString(),
              cancel_at_period_end:   subscription.cancel_at_period_end,
              updated_at:             new Date().toISOString(),
            })
            .eq('stripe_customer_id', customerId);

          if (updateErr) {
            console.error('[Webhook] checkout.session.completed: DB update failed:', updateErr.message);
            throw updateErr;
          }

          // Write the credit grant to the audit trail
          if (supabaseUserId) {
            await supabaseAdmin.from('credit_transactions').insert({
              user_id:         supabaseUserId,
              type:            'grant',
              amount:          plan.credits,
              balance_before:  0,
              balance_after:   plan.credits,
              description:     `Initial ${plan.name} subscription — ${plan.credits} credits allocated`,
              stripe_event_id: event.id,
            });
          }

          await writeAuditLog(supabaseUserId, 'subscription_activated', {
            plan:             plan.name,
            credits:          plan.credits,
            stripe_event_id:  event.id,
            subscription_id:  subscription.id,
          });

        } else if (session.mode === 'payment' && session.payment_status === 'paid') {
          // ── One-time addon credit purchase ───────────────────────────
          const supabaseUserId = (session.metadata?.supabase_user_id as string) || null;

          if (!supabaseUserId) {
            console.error('[Webhook] addon payment: missing supabase_user_id in metadata');
            break;
          }

          const lineItems = await stripe.checkout.sessions.listLineItems(session.id);
          const priceId   = lineItems.data[0]?.price?.id;

          if (!priceId) {
            console.error('[Webhook] addon payment: no price ID in line items');
            break;
          }

          const addedCredits = ADDON_MAP[priceId];
          if (!addedCredits) {
            console.error(`[Webhook] addon payment: unknown addon price ID: ${priceId}`);
            break;
          }

          // Atomic grant: use RPC (writes credit_transactions internally)
          const { error: grantErr } = await supabaseAdmin.rpc('grant_credits', {
            uid:               supabaseUserId,
            amount:            addedCredits,
            grant_type:        'addon',
            p_description:     `Credit add-on purchase — ${addedCredits} credits`,
            p_stripe_event_id: event.id,
          });

          if (grantErr) {
            console.error('[Webhook] addon grant_credits RPC failed:', grantErr.message);
            throw grantErr;
          }

          await writeAuditLog(supabaseUserId, 'addon_credits_granted', {
            credits: addedCredits, price_id: priceId, stripe_event_id: event.id,
          });
        }
        break;
      }

      // ── customer.subscription.created ──────────────────────────────────
      // Safety net: ensure subscription record is populated even if checkout event
      // was missed (e.g., webhook misconfiguration, network blip on initial setup).
      case 'customer.subscription.created': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId   = subscription.customer as string;
        const priceId      = subscription.items.data[0].price.id;
        const plan         = getPlanDetails(priceId);

        if (!plan) {
          console.error(`[Webhook] subscription.created: Unknown price ID: ${priceId}`);
          break;
        }

        // Only sync if checkout.session.completed hasn't already set the subscription ID
        const { data: existing } = await supabaseAdmin
          .from('user_subscriptions')
          .select('stripe_subscription_id, plan')
          .eq('stripe_customer_id', customerId)
          .maybeSingle();

        const alreadySet = existing?.stripe_subscription_id === subscription.id;
        if (!alreadySet) {
          await supabaseAdmin
            .from('user_subscriptions')
            .update({
              stripe_subscription_id: subscription.id,
              stripe_price_id:        priceId,
              plan:                   plan.name,
              status:                 subscription.status,
              current_period_start:   new Date((subscription as any).current_period_start * 1000).toISOString(),
              current_period_end:     new Date((subscription as any).current_period_end   * 1000).toISOString(),
              cancel_at_period_end:   subscription.cancel_at_period_end,
              updated_at:             new Date().toISOString(),
            })
            .eq('stripe_customer_id', customerId);
        }

        const userId = await getUserIdByCustomer(customerId);
        await writeAuditLog(userId, 'subscription_created_event_synced', {
          plan: plan.name, already_set: alreadySet, stripe_event_id: event.id,
        });
        break;
      }

      // ── customer.subscription.updated ──────────────────────────────────
      // Covers upgrades, downgrades, cancellation scheduling, trial end, reactivation.
      case 'customer.subscription.updated': {
        const subscription  = event.data.object as Stripe.Subscription;
        const customerId    = subscription.customer as string;
        const priceId       = subscription.items.data[0].price.id;
        const plan          = getPlanDetails(priceId);

        if (!plan) {
          console.error(`[Webhook] subscription.updated: Unknown price ID: ${priceId}`);
          break;
        }

        // Detect plan change BEFORE we overwrite the DB record
        const prevAttr = event.data.previous_attributes as Record<string, unknown> | undefined;
        const isPlanChange = prevAttr !== undefined && (
          'items' in prevAttr || 'plan' in prevAttr
        );

        // Read previous credit balance for the audit trail (before updating)
        let prevCreditsLimit = 0;
        if (isPlanChange) {
          const { data: prev } = await supabaseAdmin
            .from('user_subscriptions')
            .select('credits_limit')
            .eq('stripe_customer_id', customerId)
            .maybeSingle();
          prevCreditsLimit = prev?.credits_limit ?? 0;
        }

        // Update the subscription record
        await supabaseAdmin
          .from('user_subscriptions')
          .update({
            stripe_price_id:      priceId,
            plan:                 plan.name,
            status:               subscription.status,
            // Only update credits_limit on plan changes; leave addons intact otherwise
            ...(isPlanChange && { credits_limit: plan.credits, credits_used: 0 }),
            current_period_start: new Date((subscription as any).current_period_start * 1000).toISOString(),
            current_period_end:   new Date((subscription as any).current_period_end   * 1000).toISOString(),
            cancel_at_period_end: subscription.cancel_at_period_end,
            updated_at:           new Date().toISOString(),
          })
          .eq('stripe_customer_id', customerId);

        const userId = await getUserIdByCustomer(customerId);

        // Write plan-change audit record using the captured pre-update balance
        if (isPlanChange && userId) {
          await supabaseAdmin.from('credit_transactions').insert({
            user_id:         userId,
            type:            'adjustment',
            amount:          plan.credits,
            balance_before:  prevCreditsLimit,
            balance_after:   plan.credits,
            description:     `Plan changed to ${plan.name} — credits adjusted to ${plan.credits}`,
            stripe_event_id: event.id,
          });
        }

        await writeAuditLog(userId, 'subscription_updated', {
          plan:                plan.name,
          status:              subscription.status,
          cancel_at_period_end: subscription.cancel_at_period_end,
          is_plan_change:      isPlanChange,
          stripe_event_id:     event.id,
        });
        break;
      }

      // ── customer.subscription.deleted ──────────────────────────────────
      // Subscription fully canceled — reset to free tier.
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId   = subscription.customer as string;

        await supabaseAdmin
          .from('user_subscriptions')
          .update({
            plan:                   'free',
            status:                 'canceled',
            // §4: Free Allocation = 60 credits/mo, capped at 2/day by daily reset logic
            credits_limit:          60,
            credits_used:           0,
            last_credit_reset_at:   new Date().toISOString(),
            stripe_subscription_id: null,
            stripe_price_id:        null,
            cancel_at_period_end:   false,
            updated_at:             new Date().toISOString(),
          })
          .eq('stripe_customer_id', customerId);

        const userId = await getUserIdByCustomer(customerId);
        await writeAuditLog(userId, 'subscription_canceled', { stripe_event_id: event.id });
        break;
      }

      // ── invoice.paid ───────────────────────────────────────────────────
      // IMPORTANT: the correct event is "invoice.paid" — NOT "invoice.payment_succeeded".
      // For subscription_cycle billing_reason → renewal: reset credits atomically.
      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice & {
          subscription?: string;
          billing_reason?: string;
          customer: string;
        };

        if (invoice.billing_reason === 'subscription_cycle' && invoice.subscription) {
          const customerId     = invoice.customer;
          const subscriptionId = invoice.subscription;

          const userId = await getUserIdByCustomer(customerId);
          if (!userId) {
            console.error(`[Webhook] invoice.paid: No user found for customer ${customerId}`);
            break;
          }

          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          const priceId      = subscription.items.data[0].price.id;
          const plan         = getPlanDetails(priceId);

          if (!plan) {
            console.error(`[Webhook] invoice.paid: Unknown price ID: ${priceId}`);
            break;
          }

          // Atomic renewal: resets credits_used to 0, sets credits_limit to plan allocation,
          // and writes the credit_transactions audit row — all in one DB transaction
          const { error: renewalErr } = await supabaseAdmin.rpc('reset_credits_for_renewal', {
            uid:               userId,
            new_limit:         plan.credits,
            p_stripe_event_id: event.id,
          });

          if (renewalErr) {
            console.error('[Webhook] reset_credits_for_renewal failed:', renewalErr.message);
            throw renewalErr;
          }

          // Update period dates from the renewed subscription
          await supabaseAdmin
            .from('user_subscriptions')
            .update({
              status:               subscription.status,
              current_period_start: new Date((subscription as any).current_period_start * 1000).toISOString(),
              current_period_end:   new Date((subscription as any).current_period_end   * 1000).toISOString(),
              updated_at:           new Date().toISOString(),
            })
            .eq('stripe_customer_id', customerId);

          await writeAuditLog(userId, 'subscription_renewal_credits_reset', {
            plan:            plan.name,
            new_credits:     plan.credits,
            stripe_event_id: event.id,
          });
        }
        break;
      }

      // ── invoice.payment_failed ─────────────────────────────────────────
      // Mark subscription past_due so UI shows a payment failure banner.
      case 'invoice.payment_failed': {
        const invoice    = event.data.object as Stripe.Invoice & { customer: string };
        const customerId = invoice.customer;

        const { error: updateErr } = await supabaseAdmin
          .from('user_subscriptions')
          .update({ status: 'past_due', updated_at: new Date().toISOString() })
          .eq('stripe_customer_id', customerId);

        if (updateErr) {
          console.error('[Webhook] invoice.payment_failed: DB update failed:', updateErr.message);
          throw updateErr;
        }

        const userId = await getUserIdByCustomer(customerId);
        await writeAuditLog(userId, 'payment_failed', {
          customer_id: customerId, stripe_event_id: event.id,
        });
        break;
      }

      default:
        // Log unhandled events for debug visibility — do NOT throw
        console.log(`[Stripe Webhook] Unhandled event type: ${event.type} (${event.id})`);
    }

    // ── 4. Mark event processed (idempotency store) ───────────────────────
    await markEventProcessed(event.id, event.type);
    console.log(`[Stripe Webhook] Event processed successfully: ${event.id}`);
    return NextResponse.json({ received: true });

  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[Stripe Webhook] FATAL handler error for ${event.type} (${event.id}):`, msg);
    // Do NOT mark as processed — Stripe will retry automatically
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }
}
