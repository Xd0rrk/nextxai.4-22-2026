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

    const { searchParams } = new URL(req.url);
    const sort = searchParams.get('sort') ?? 'recent';
    const filter = searchParams.get('filter') ?? 'all';

    // Get user ID
    const { data: profile } = await supabaseAdmin
      .from('user_profiles')
      .select('id')
      .eq('email', session.user.email)
      .single();

    if (!profile) {
      return NextResponse.json([]);
    }

    let query = supabaseAdmin
      .from('generations')
      .select('id, image_url, prompt, preset, resolution, quality_level, credits_used, processing_time_ms, status, created_at')
      .eq('user_id', profile.id);

    // Apply status filter
    if (filter === 'completed') {
      query = query.eq('status', 'completed');
    } else if (filter === 'failed') {
      query = query.eq('status', 'failed');
    }

    // Apply sort
    query = query.order('created_at', { ascending: sort === 'oldest' });

    // Limit to last 100
    query = query.limit(100);

    const { data: generations, error } = await query;

    if (error) {
      console.error('Gallery fetch error:', error);
      return NextResponse.json({ error: 'Failed to fetch gallery' }, { status: 500 });
    }

    return NextResponse.json(generations ?? []);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('Gallery API error:', msg);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
