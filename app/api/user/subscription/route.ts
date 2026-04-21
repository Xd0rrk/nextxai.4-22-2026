import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, supabaseAdmin } from '@/lib/supabase-admin';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // ── Pre-sync credits (enforces daily reset) ───────────────────────────
    await supabaseAdmin.rpc('sync_user_credits', { uid: user.id });

    type SubRow = {
      plan: string | null;
      status: string | null;
      current_period_start: string | null;
      current_period_end: string | null;
      credits_used: number | null;
      credits_limit: number | null;
      cancel_at_period_end: boolean | null;
      stripe_customer_id: string | null;
      stripe_subscription_id: string | null;
    };

    const { data: sub } = await supabaseAdmin
      .from('user_subscriptions')
      .select(
        'plan, status, current_period_start, current_period_end, ' +
        'credits_used, credits_limit, cancel_at_period_end, ' +
        'stripe_customer_id, stripe_subscription_id'
      )
      .eq('user_id', user.id)
      .returns<SubRow[]>()
      .single();

    if (!sub) {
      // Provision default free record on first access
      await supabaseAdmin.from('user_subscriptions').upsert(
        {
          user_id:              user.id,
          plan:                 'free',
          status:               'active',
          credits_used:         0,
          credits_limit:        2,
          last_credit_reset_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );

      return NextResponse.json({
        plan:              'free',
        status:            'active',
        credits_used:      0,
        credits_limit:     2,
        credits_remaining: 2,
      });
    }

    const creditsRemaining = Math.max(
      0,
      (sub.credits_limit ?? 0) - (sub.credits_used ?? 0)
    );

    return NextResponse.json({
      plan:                   sub.plan,
      status:                 sub.status,
      current_period_start:   sub.current_period_start,
      current_period_end:     sub.current_period_end,
      credits_used:           sub.credits_used ?? 0,
      credits_limit:          sub.credits_limit ?? 0,
      cancel_at_period_end:   sub.cancel_at_period_end,
      stripe_customer_id:     sub.stripe_customer_id,
      stripe_subscription_id: sub.stripe_subscription_id,
      credits_remaining:      creditsRemaining,
    });
  } catch (error: unknown) {
    console.error('Subscription Fetch Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch subscription data' },
      { status: 500 }
    );
  }
}
