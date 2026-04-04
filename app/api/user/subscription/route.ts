import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { createClient } from '@supabase/supabase-js';
import { authOptions } from '@/lib/auth';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: profile } = await supabaseAdmin
      .from('user_subscriptions')
      .select('plan, status, current_period_start, current_period_end, generation_count, generation_limit, cancel_at_period_end')
      .eq('email', session.user.email)
      .single();

    if (!profile) {
      return NextResponse.json({
        plan: 'Starter Plan', 
        status: 'active',
        generation_count: 0,
        generation_limit: 100, 
      });
    }

    return NextResponse.json(profile);
  } catch (error: any) {
    console.error('Subscription Fetch Error:', error);
    return NextResponse.json({ error: 'Failed to fetch' }, { status: 500 });
  }
}
