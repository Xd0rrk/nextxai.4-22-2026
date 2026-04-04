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

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userEmail = session.user.email;

    // Retrieve stripe_customer_id
    const { data: profile } = await supabaseAdmin
      .from('user_subscriptions')
      .select('stripe_customer_id')
      .eq('email', userEmail)
      .single();

    if (!profile?.stripe_customer_id) {
      return NextResponse.json(
        { error: 'No active Stripe customer found. Please subscribe to a plan first.' },
        { status: 400 }
      );
    }

    const origin = req.headers.get('origin') || process.env.NEXTAUTH_URL;

    // Create a customer portal session
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: profile.stripe_customer_id,
      return_url: `${origin}/dashboard/billing`,
    });

    return NextResponse.json({ url: portalSession.url });
  } catch (error: any) {
    console.error('Stripe Portal Error:', error);
    return NextResponse.json(
      { error: 'Failed to create customer portal session.' },
      { status: 500 }
    );
  }
}
