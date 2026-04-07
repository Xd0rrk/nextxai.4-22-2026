import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, supabaseAdmin } from '@/lib/supabase-admin';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: sub } = await supabaseAdmin
      .from('user_subscriptions')
      .select('plan, status, current_period_start, current_period_end, credits_used, credits_limit, cancel_at_period_end, stripe_customer_id')
      .eq('user_id', user.id)
      .single();

    if (!sub) {
      // Upsert default free subscription record
      await supabaseAdmin.from('user_subscriptions').upsert({
        user_id: user.id,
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
