import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, supabaseAdmin } from '@/lib/supabase-admin';
import Stripe from 'stripe';

// @ts-ignore
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16' as any,
});

// Allowed Stripe price IDs — hard server-side whitelist to prevent
// clients from passing arbitrary price IDs (e.g., $0 test prices)
const ALLOWED_SUBSCRIPTION_PRICE_IDS = new Set([
  process.env.STRIPE_PRICE_STARTER,
  process.env.STRIPE_PRICE_PRO,
  process.env.STRIPE_PRICE_ULTIMATE,
].filter(Boolean));

const ALLOWED_ADDON_PRICE_IDS = new Set([
  process.env.STRIPE_PRICE_ADDON_100,
  process.env.STRIPE_PRICE_ADDON_250,
  process.env.STRIPE_PRICE_ADDON_500,
].filter(Boolean));

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { priceId, mode = 'subscription' } = await req.json();

    if (!priceId) {
      return NextResponse.json({ error: 'Price ID is required' }, { status: 400 });
    }

    // ── SERVER-SIDE PRICE WHITELIST ─────────────────────────────────────────
    // Never trust the client to pass a valid price — validate every price server-side.
    if (mode === 'subscription' && !ALLOWED_SUBSCRIPTION_PRICE_IDS.has(priceId)) {
      console.warn(`[Checkout] Rejected non-whitelisted subscription priceId: ${priceId} for user ${user.id}`);
      return NextResponse.json({ error: 'Invalid price ID' }, { status: 400 });
    }
    if (mode === 'payment' && !ALLOWED_ADDON_PRICE_IDS.has(priceId)) {
      console.warn(`[Checkout] Rejected non-whitelisted addon priceId: ${priceId} for user ${user.id}`);
      return NextResponse.json({ error: 'Invalid price ID' }, { status: 400 });
    }
    if (mode !== 'subscription' && mode !== 'payment') {
      return NextResponse.json({ error: 'Invalid checkout mode' }, { status: 400 });
    }

    // ── Lookup or create Stripe customer ────────────────────────────────────
    const { data: existingSub } = await supabaseAdmin
      .from('user_subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .maybeSingle();

    let customerId = existingSub?.stripe_customer_id;

    if (!customerId) {
      // Verify this customer doesn't already exist in Stripe by email
      // (prevents duplicate customers on multiple signup attempts)
      const existingCustomers = await stripe.customers.list({
        email: user.email,
        limit: 1,
      });

      if (existingCustomers.data.length > 0) {
        customerId = existingCustomers.data[0].id;
      } else {
        const customer = await stripe.customers.create({
          email:    user.email,
          metadata: { supabase_user_id: user.id },
        });
        customerId = customer.id;
      }

      // Persist the customer ID
      await supabaseAdmin.from('user_subscriptions').upsert(
        {
          user_id:            user.id,
          stripe_customer_id: customerId,
          plan:               'free',
          status:             'active',
          credits_used:       0,
          credits_limit:      0,
          updated_at:         new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );
    }

    const origin = req.headers.get('origin') || process.env.NEXT_PUBLIC_SITE_URL || 'https://localhost:3000';

    // ── Build Stripe Checkout Session ───────────────────────────────────────
    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      customer:             customerId,
      mode:                 mode as Stripe.Checkout.SessionCreateParams.Mode,
      payment_method_types: ['card'],
      line_items:           [{ price: priceId, quantity: 1 }],
      success_url:          `${origin}/dashboard/billing?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:           `${origin}/dashboard/billing?canceled=true`,
      client_reference_id:  user.id,
      allow_promotion_codes: true,
      metadata: {
        supabase_user_id: user.id,
        price_id:         priceId,
        mode,
      },
    };

    // For subscriptions, also embed user ID in subscription metadata
    // so the webhook has multiple ways to resolve the user
    if (mode === 'subscription') {
      sessionParams.subscription_data = {
        metadata: { supabase_user_id: user.id },
      };
    }

    const checkoutSession = await stripe.checkout.sessions.create(sessionParams);

    console.log(`[Checkout] Session created: ${checkoutSession.id} for user ${user.id}, price ${priceId}`);
    return NextResponse.json({ url: checkoutSession.url });

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('[Checkout] Error:', msg);
    return NextResponse.json({ error: 'Failed to create checkout session.' }, { status: 500 });
  }
}
