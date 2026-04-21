import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, supabaseAdmin } from '@/lib/supabase-admin';
import Stripe from 'stripe';

// @ts-ignore
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16' as any,
});

// Server-side mapping: addon ID → Stripe price ID + credit amount
// The client NEVER sends the credit amount — the server resolves it from the addon ID.
const ADDON_CATALOG: Record<string, { priceId: string; credits: number; label: string }> = {
  addon_100: {
    priceId: process.env.STRIPE_PRICE_ADDON_100!,
    credits: 100,
    label:   '100 Credits',
  },
  addon_250: {
    priceId: process.env.STRIPE_PRICE_ADDON_250!,
    credits: 250,
    label:   '250 Credits',
  },
  addon_500: {
    priceId: process.env.STRIPE_PRICE_ADDON_500!,
    credits: 500,
    label:   '500 Credits',
  },
};

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { addonId } = await req.json();

    if (!addonId) {
      return NextResponse.json({ error: 'addonId is required' }, { status: 400 });
    }

    // Whitelist check — never trust client-provided product IDs directly
    const addon = ADDON_CATALOG[addonId];
    if (!addon) {
      console.warn(`[Credits/Addons] Invalid addonId: ${addonId} from user ${user.id}`);
      return NextResponse.json({ error: 'Invalid addon ID' }, { status: 400 });
    }

    if (!addon.priceId) {
      console.error(`[Credits/Addons] Stripe price ID not configured for addon: ${addonId}`);
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }

    // Verify user has an active paid subscription before allowing addon purchase
    const { data: sub } = await supabaseAdmin
      .from('user_subscriptions')
      .select('stripe_customer_id, plan, status')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!sub?.stripe_customer_id) {
      return NextResponse.json(
        { error: 'No Stripe customer found. Please subscribe to a plan first.' },
        { status: 400 }
      );
    }

    if (sub.plan === 'free' || sub.status !== 'active') {
      return NextResponse.json(
        { error: 'Credit add-ons are only available for active subscribers.' },
        { status: 403 }
      );
    }

    const origin = req.headers.get('origin') || process.env.NEXT_PUBLIC_SITE_URL || 'https://localhost:3000';

    const session = await stripe.checkout.sessions.create({
      customer:              sub.stripe_customer_id,
      mode:                  'payment',
      payment_method_types:  ['card'],
      line_items:            [{ price: addon.priceId, quantity: 1 }],
      success_url:           `${origin}/dashboard/billing?addon_success=true&credits=${addon.credits}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:            `${origin}/dashboard/billing?addon_canceled=true`,
      client_reference_id:   user.id,
      metadata: {
        supabase_user_id: user.id,
        addon_id:         addonId,
        credits:          String(addon.credits),
      },
    });

    console.log(`[Credits/Addons] Checkout created: ${session.id} for user ${user.id}, addon ${addonId}`);
    return NextResponse.json({ url: session.url });

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('[Credits/Addons] Error:', msg);
    return NextResponse.json({ error: 'Failed to create addon checkout session.' }, { status: 500 });
  }
}
