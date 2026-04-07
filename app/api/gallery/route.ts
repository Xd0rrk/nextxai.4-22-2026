import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, supabaseAdmin } from '@/lib/supabase-admin';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const sort = searchParams.get('sort') ?? 'recent';
    const filter = searchParams.get('filter') ?? 'all';

    let query = supabaseAdmin
      .from('generations')
      .select('id, image_url, prompt, preset, resolution, quality_level, credits_used, processing_time_ms, status, created_at')
      .eq('user_id', user.id);

    if (filter === 'completed') {
      query = query.eq('status', 'completed');
    } else if (filter === 'failed') {
      query = query.eq('status', 'failed');
    }

    query = query.order('created_at', { ascending: sort === 'oldest' });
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
