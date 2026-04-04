import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { createClient } from '@supabase/supabase-js';
import { authOptions } from '@/lib/auth';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: generationId } = await params;

    const { data: gen, error } = await supabaseAdmin
      .from('generations')
      .select(
        'id, status, image_url, r2_generated_path, preset, model_name, resolution, quality_level, credits_used, processing_time_ms, error_message, retry_count, created_at'
      )
      .eq('id', generationId)
      .single();

    if (error || !gen) {
      return NextResponse.json({ error: 'Generation not found' }, { status: 404 });
    }

    return NextResponse.json(gen);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('Status poll error:', msg);
    return NextResponse.json({ error: 'Failed to fetch generation status' }, { status: 500 });
  }
}
