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

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature') as string;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, endpointSecret);
  } catch (error: any) {
    console.error('Webhook signature verification failed:', error.message);
    return NextResponse.json({ error: `Webhook Error: ${error.message}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        
        // Ensure this is a subscription checkout
        if (session.mode === 'subscription' && session.subscription) {
            const subscriptionId = session.subscription as string;
            const customerId = session.customer as string;
            
            // Retrieve full subscription from Stripe to get price details
            const subscription = await stripe.subscriptions.retrieve(subscriptionId);
            const priceId = subscription.items.data[0].price.id;
            
            // Map Price ID to logic (You would configure this map or DB config)
            const isPro = true; // Temporary logic: Assume pro plan for this checkout
            const newPlanName = isPro ? 'Pro Plan' : 'Starter Plan';
            const generationLimit = isPro ? 500 : 100;

            await supabaseAdmin.from('user_subscriptions')
              .update({
                stripe_subscription_id: subscription.id,
                stripe_price_id: priceId,
                plan: newPlanName,
                status: subscription.status,
                current_period_start: new Date((subscription as any).current_period_start * 1000).toISOString(),
                current_period_end: new Date((subscription as any).current_period_end * 1000).toISOString(),
                cancel_at_period_end: subscription.cancel_at_period_end,
                generation_limit: generationLimit,
                updated_at: new Date().toISOString(),
              })
              .eq('stripe_customer_id', customerId);
        }
        break;
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;
        const priceId = subscription.items.data[0].price.id;
        
        const isPro = true; // Reassess based on your priceId mapping logic
        const planName = isPro ? 'Pro Plan' : 'Starter Plan';
        const limit = isPro ? 500 : 100;

        await supabaseAdmin.from('user_subscriptions')
            .update({
              stripe_price_id: priceId,
              plan: planName,
              status: subscription.status,
              current_period_start: new Date((subscription as any).current_period_start * 1000).toISOString(),
              current_period_end: new Date((subscription as any).current_period_end * 1000).toISOString(),
              cancel_at_period_end: subscription.cancel_at_period_end,
              generation_limit: subscription.status === 'active' ? limit : 0,
              updated_at: new Date().toISOString(),
            })
            .eq('stripe_customer_id', customerId);
        break;
      }
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('Webhook handler error:', error);
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }
}
