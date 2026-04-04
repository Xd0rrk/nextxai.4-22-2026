import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { authOptions } from '@/lib/auth';

// @ts-ignore
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16' as any,
});

// Using service role to look up the customer ID reliably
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

    const { priceId } = await req.json();
    if (!priceId) {
      return NextResponse.json({ error: 'Price ID is required' }, { status: 400 });
    }

    const userEmail = session.user.email;

    // 1. Check if user already exists in Stripe via our DB
    const { data: profile } = await supabaseAdmin
      .from('user_subscriptions')
      .select('stripe_customer_id, user_id')
      .eq('email', userEmail) // Assuming email is synced or we can match via profiles
      .single();

    let customerId = profile?.stripe_customer_id;

    // If no customer ID, Create a new Stripe Customer
    if (!customerId) {
        // Find user by email in profiles to get user_id
        const { data: userProfile } = await supabaseAdmin
            .from('user_profiles')
            .select('id')
            .eq('email', userEmail)
            .single();

        if (!userProfile) {
            return NextResponse.json({ error: 'User profile not found' }, { status: 404 });
        }

        const customer = await stripe.customers.create({
            email: userEmail,
            metadata: {
                supabase_user_id: userProfile.id,
            },
        });
        customerId = customer.id;

        // Save new customer ID to user_subscriptions (upsert)
        await supabaseAdmin.from('user_subscriptions').upsert({
            user_id: userProfile.id,
            stripe_customer_id: customerId,
            email: userEmail,
            status: 'incomplete', // Default status before they pay
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        });
    }

    // 2. Create Stripe Checkout Session
    const origin = req.headers.get('origin') || process.env.NEXTAUTH_URL;
    
    const checkoutSession = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${origin}/dashboard/billing?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/dashboard/billing?canceled=true`,
      // Allows linking the payment back to the user via webhook
      client_reference_id: profile?.user_id, 
    });

    return NextResponse.json({ url: checkoutSession.url });
  } catch (error: any) {
    console.error('Stripe Checkout Error:', error);
    return NextResponse.json(
      { error: 'Failed to create checkout session.' },
      { status: 500 }
    );
  }
}
