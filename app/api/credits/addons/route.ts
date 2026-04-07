import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, supabaseAdmin } from '@/lib/supabase-admin';
import Stripe from 'stripe';

// @ts-ignore
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16' as any,
});

// ─── Plan §9.3: Credit Add-on Packages ────────────────────────────────────────
const ADDON_PACKAGES = [
  {
    id: 'addon_100',
    credits: 100,
    price: 4.99,
    priceId: process.env.STRIPE_PRICE_ADDON_100 || 'price_addon_100',
    label: '100 Credits',
  },
  {
    id: 'addon_250',
    credits: 250,
    price: 9.99,
    priceId: process.env.STRIPE_PRICE_ADDON_250 || 'price_addon_250',
    label: '250 Credits',
  },
  {
    id: 'addon_500',
    credits: 500,
    price: 18.99,
    priceId: process.env.STRIPE_PRICE_ADDON_500 || 'price_addon_500',
    label: '500 Credits',
  },
];

// GET: List available addon packages (public — no auth needed)
export async function GET() {
  return NextResponse.json({ addons: ADDON_PACKAGES });
}

// POST: Purchase a credit add-on
export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { addonId } = await req.json();
    const addon = ADDON_PACKAGES.find((a) => a.id === addonId);

    if (!addon) {
      return NextResponse.json({ error: 'Invalid addon package' }, { status: 400 });
    }

    const { data: sub } = await supabaseAdmin
      .from('user_subscriptions')
      .select('stripe_customer_id, status, plan')
      .eq('user_id', user.id)
      .single();

    // Only paid users can buy add-ons
    if (!sub || sub.plan === 'free') {
      return NextResponse.json(
        { error: 'Credit add-ons are available for paid subscribers only.' },
        { status: 403 }
      );
    }

    if (!sub.stripe_customer_id) {
      return NextResponse.json(
        { error: 'No Stripe customer found. Please subscribe to a plan first.' },
        { status: 400 }
      );
    }

    const origin = req.headers.get('origin') || process.env.NEXT_PUBLIC_SITE_URL;

    const checkoutSession = await stripe.checkout.sessions.create({
      customer: sub.stripe_customer_id,
      mode: 'payment',
      payment_method_types: ['card'],
      line_items: [{ price: addon.priceId, quantity: 1 }],
      success_url: `${origin}/dashboard/billing?addon_success=true&credits=${addon.credits}`,
      cancel_url: `${origin}/dashboard/billing?addon_canceled=true`,
      metadata: {
        supabase_user_id: user.id,
        addon_credits: addon.credits.toString(),
        addon_id: addonId,
      },
    });

    return NextResponse.json({ url: checkoutSession.url });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('Credit addon error:', msg);
    return NextResponse.json({ error: 'Failed to create addon checkout' }, { status: 500 });
  }
}
