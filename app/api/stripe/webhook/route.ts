import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

// @ts-ignore
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16' as any,
});

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!;

// ─── Plan Mapping (§9.2) ───────────────────────────────────────────────────
// Map Stripe Price IDs → Plan name + credit allocation
// These must match your actual Stripe price IDs in the dashboard
const PLAN_MAP: Record<string, { name: string; credits: number }> = {
  // Starter: $2.99/month, 80 credits
  [process.env.STRIPE_PRICE_STARTER || 'price_starter']: { name: 'starter', credits: 80 },
  // Pro: $9.99/month, 300 credits
  [process.env.STRIPE_PRICE_PRO || 'price_pro']: { name: 'pro', credits: 300 },
  // Ultimate: $14.99/month, 700 credits
  [process.env.STRIPE_PRICE_ULTIMATE || 'price_ultimate']: { name: 'ultimate', credits: 700 },
};

const ADDON_MAP: Record<string, number> = {
  [process.env.STRIPE_PRICE_ADDON_100 || 'price_addon_100']: 100,
  [process.env.STRIPE_PRICE_ADDON_250 || 'price_addon_250']: 250,
  [process.env.STRIPE_PRICE_ADDON_500 || 'price_addon_500']: 500,
};

function getPlanDetails(priceId: string): { name: string; credits: number } {
  return PLAN_MAP[priceId] ?? { name: 'starter', credits: 80 };
}

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature') as string;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, endpointSecret);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('Webhook signature verification failed:', msg);
    return NextResponse.json({ error: `Webhook Error: ${msg}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      // ─── New subscription checkout completed ──────────────────────────────
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;

        if (session.mode === 'subscription' && session.subscription) {
          const subscriptionId = session.subscription as string;
          const customerId = session.customer as string;

          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          const priceId = subscription.items.data[0].price.id;
          const plan = getPlanDetails(priceId);

          await supabaseAdmin
            .from('user_subscriptions')
            .update({
              stripe_subscription_id: subscription.id,
              stripe_price_id: priceId,
              plan: plan.name,
              status: subscription.status,
              credits_used: 0,          // Reset usage on new subscription
              credits_limit: plan.credits, // Allocate credits per plan
              current_period_start: new Date((subscription as any).current_period_start * 1000).toISOString(),
              current_period_end: new Date((subscription as any).current_period_end * 1000).toISOString(),
              cancel_at_period_end: subscription.cancel_at_period_end,
              updated_at: new Date().toISOString(),
            })
            .eq('stripe_customer_id', customerId);
        } else if (session.mode === 'payment' && session.payment_status === 'paid') {
          const customerId = session.customer as string;
          
          // Get the line items to find which addon was purchased
          const lineItems = await stripe.checkout.sessions.listLineItems(session.id);
          const priceId = lineItems.data[0]?.price?.id;
          
          if (priceId && ADDON_MAP[priceId]) {
            const addedCredits = ADDON_MAP[priceId];
            
            // Get current user_subscriptions to increment credits_limit
            const { data: subData } = await supabaseAdmin
              .from('user_subscriptions')
              .select('credits_limit')
              .eq('stripe_customer_id', customerId)
              .single();
              
            if (subData) {
              await supabaseAdmin
                .from('user_subscriptions')
                .update({
                  credits_limit: subData.credits_limit + addedCredits,
                  updated_at: new Date().toISOString(),
                })
                .eq('stripe_customer_id', customerId);
            }
          }
        }
        break;
      }

      // ─── Subscription updated (plan change, renewal, etc.) ─────────────────
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;
        const priceId = subscription.items.data[0].price.id;
        const plan = getPlanDetails(priceId);

        // On renewal (period advances): reset credits_used to 0
        const prevAttributes = event.data.previous_attributes as any;
        const isRenewal = prevAttributes?.current_period_start !== undefined;

        await supabaseAdmin
          .from('user_subscriptions')
          .update({
            stripe_price_id: priceId,
            plan: plan.name,
            status: subscription.status,
            credits_limit: subscription.status === 'active' ? plan.credits : 0,
            ...(isRenewal ? { credits_used: 0 } : {}), // Reset on renewal
            current_period_start: new Date((subscription as any).current_period_start * 1000).toISOString(),
            current_period_end: new Date((subscription as any).current_period_end * 1000).toISOString(),
            cancel_at_period_end: subscription.cancel_at_period_end,
            updated_at: new Date().toISOString(),
          })
          .eq('stripe_customer_id', customerId);
        break;
      }

      // ─── Subscription cancelled ────────────────────────────────────────────
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        await supabaseAdmin
          .from('user_subscriptions')
          .update({
            plan: 'free',
            status: 'canceled',
            credits_limit: 0,
            stripe_subscription_id: null,
            stripe_price_id: null,
            cancel_at_period_end: false,
            updated_at: new Date().toISOString(),
          })
          .eq('stripe_customer_id', customerId);
        break;
      }

      // ─── Invoice paid (covers renewals) ──────────────────────────────────
      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice & { subscription?: string; billing_reason?: string };
        if (invoice.billing_reason === 'subscription_cycle') {
          // Renewal: reset credits
          const customerId = invoice.customer as string;
          const subscriptionId = invoice.subscription as string | undefined;

          if (subscriptionId) {
            const subscription = await stripe.subscriptions.retrieve(subscriptionId);
            const priceId = subscription.items.data[0].price.id;
            const plan = getPlanDetails(priceId);

            await supabaseAdmin
              .from('user_subscriptions')
              .update({
                credits_used: 0,
                credits_limit: plan.credits,
                updated_at: new Date().toISOString(),
              })
              .eq('stripe_customer_id', customerId);
          }
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('Webhook handler error:', msg);
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }
}
