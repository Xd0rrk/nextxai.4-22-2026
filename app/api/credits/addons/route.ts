import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { authOptions } from '@/lib/auth';

// @ts-ignore
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16' as any,
});

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// ─── Plan §9.3: Credit Add-on Packages ───────────────────────────────────────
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

// GET: List available addon packages
export async function GET() {
  return NextResponse.json({ addons: ADDON_PACKAGES });
}

// POST: Purchase a credit add-on
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { addonId } = await req.json();
    const addon = ADDON_PACKAGES.find((a) => a.id === addonId);

    if (!addon) {
      return NextResponse.json({ error: 'Invalid addon package' }, { status: 400 });
    }

    // Get user profile and subscription
    const { data: userProfile } = await supabaseAdmin
      .from('user_profiles')
      .select('id')
      .eq('email', session.user.email)
      .single();

    if (!userProfile) {
      return NextResponse.json({ error: 'User profile not found' }, { status: 404 });
    }

    const { data: sub } = await supabaseAdmin
      .from('user_subscriptions')
      .select('stripe_customer_id, status, plan')
      .eq('user_id', userProfile.id)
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

    const origin = req.headers.get('origin') || process.env.NEXTAUTH_URL;

    // Create a one-time payment checkout session for the add-on
    const checkoutSession = await stripe.checkout.sessions.create({
      customer: sub.stripe_customer_id,
      mode: 'payment',
      payment_method_types: ['card'],
      line_items: [{ price: addon.priceId, quantity: 1 }],
      success_url: `${origin}/dashboard/billing?addon_success=true&credits=${addon.credits}`,
      cancel_url: `${origin}/dashboard/billing?addon_canceled=true`,
      metadata: {
        supabase_user_id: userProfile.id,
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
