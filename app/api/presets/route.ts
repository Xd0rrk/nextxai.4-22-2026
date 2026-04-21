import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, supabaseAdmin } from '@/lib/supabase-admin';

/**
 * GET /api/presets
 *
 * Returns the public-safe preset list for display in the UI.
 *
 * §3 PROMPT PROTECTION — This endpoint NEVER returns:
 *   - prompt
 *   - preferred_model
 *   - fallback_models
 *   - Any internal generation parameters
 *
 * Only metadata safe for UI display is returned.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Query the public-safe view — prompt and model fields are excluded at the DB level
    const { data: presets, error } = await supabaseAdmin
      .from('presets_public')
      .select('id, name, slug, category, description, thumb_url, sort_order')
      .order('sort_order', { ascending: true });

    if (error) {
      console.error('[Presets API] DB error:', error.message);
      return NextResponse.json(
        { error: 'Failed to load presets' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      presets: presets ?? [],
      count:   (presets ?? []).length,
    });

  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.error('[Presets API] Fatal error:', msg);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
