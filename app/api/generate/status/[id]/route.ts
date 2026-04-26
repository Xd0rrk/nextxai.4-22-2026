/**
 * ─── app/api/generate/status/[id]/route.ts ───────────────────────────────────
 *
 * VULN-03 FIX: Generation status endpoint now enforces user ownership.
 * The query ALWAYS filters by BOTH id AND user_id.
 * Returns 404 for any record the requesting user does not own —
 * never 403, to avoid confirming that the generation record exists.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, supabaseAdmin } from '@/lib/supabase-admin';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: generationId } = await params;

    // VULN-03 FIX: Always join on user_id — never look up by id alone.
    // Returns 404 for records the user does not own (does not reveal existence).
    const { data: gen, error } = await supabaseAdmin
      .from('generations')
      .select(
        'id, status, image_url, r2_generated_path, preset, resolution, quality_level, credits_used, processing_time_ms, error_message, retry_count, created_at'
      )
      .eq('id', generationId)
      .eq('user_id', user.id)   // ← ownership enforcement
      .single();

    if (error || !gen) {
      // 404 regardless of reason — do NOT reveal whether the record exists
      return NextResponse.json({ error: 'Not found.' }, { status: 404 });
    }

    // Remap image_url to proxy path for safety
    // (in case legacy records have public R2 URLs stored)
    const safeImageUrl = gen.image_url?.startsWith('/api/image/')
      ? gen.image_url
      : gen.image_url
        ? `/api/image/${gen.id}`
        : null;

    return NextResponse.json({
      ...gen,
      image_url: safeImageUrl,
      // model_name intentionally omitted — do not expose internal model details
    });

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('[Status] Poll error:', msg);
    return NextResponse.json({ error: 'Failed to fetch generation status' }, { status: 500 });
  }
}
