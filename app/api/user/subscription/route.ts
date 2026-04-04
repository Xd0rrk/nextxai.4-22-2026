import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { createClient } from '@supabase/supabase-js';
import { authOptions } from '@/lib/auth';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Look up user by email in user_profiles first, then join to subscriptions
    const { data: profile } = await supabaseAdmin
      .from('user_profiles')
      .select('id')
      .eq('email', session.user.email)
      .single();

    if (!profile?.id) {
      // New user — return free tier defaults
      return NextResponse.json({
        plan: 'free',
        status: 'active',
        credits_used: 0,
        credits_limit: 0,
      });
    }

    const { data: sub } = await supabaseAdmin
      .from('user_subscriptions')
      .select('plan, status, current_period_start, current_period_end, credits_used, credits_limit, cancel_at_period_end, stripe_customer_id')
      .eq('user_id', profile.id)
      .single();

    if (!sub) {
      // Upsert a default subscription record
      await supabaseAdmin.from('user_subscriptions').upsert({
        user_id: profile.id,
        plan: 'free',
        status: 'active',
        credits_used: 0,
        credits_limit: 0,
      }, { onConflict: 'user_id' });

      return NextResponse.json({
        plan: 'free',
        status: 'active',
        credits_used: 0,
        credits_limit: 0,
      });
    }

    return NextResponse.json(sub);
  } catch (error: unknown) {
    console.error('Subscription Fetch Error:', error);
    return NextResponse.json({ error: 'Failed to fetch subscription data' }, { status: 500 });
  }
}
