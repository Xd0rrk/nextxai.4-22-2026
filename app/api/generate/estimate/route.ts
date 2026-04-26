/**
 * ─── app/api/generate/estimate/route.ts ──────────────────────────────────────
 *
 * CONCERN-03: Server-side credit estimate endpoint.
 * The server is the single source of truth for credit costs.
 * The UI uses this to display the authoritative cost BEFORE the user submits,
 * so that display and deduction always match even after pricing updates.
 *
 * POST /api/generate/estimate
 * Body: { preset_id: string, aspect_ratio: string, quality: string }
 * Returns: { credit_cost: number, breakdown: { base, resolution_mult, aspect_mult } }
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, supabaseAdmin } from '@/lib/supabase-admin';
import { validateAndResolveResolution } from '@/lib/constants/resolutionMatrix';
import { computeCreditCost } from '@/lib/constants/pricing';

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { preset_id, aspect_ratio, quality } = body;

    if (!preset_id || !aspect_ratio || !quality) {
      return NextResponse.json(
        { error: 'preset_id, aspect_ratio, and quality are required.' },
        { status: 400 }
      );
    }

    // ── VULN-05: Validate aspect_ratio and quality via allowlist ─────────────
    let validated;
    try {
      validated = validateAndResolveResolution(aspect_ratio, quality);
    } catch {
      return NextResponse.json(
        { error: 'Invalid aspect_ratio or quality value.' },
        { status: 400 }
      );
    }

    // ── Fetch preset for the preferred_model ─────────────────────────────────
    const { data: preset, error: presetError } = await supabaseAdmin
      .from('presets')
      .select('preferred_model')
      .eq('id', preset_id)
      .eq('is_active', true)
      .single();

    if (presetError || !preset) {
      return NextResponse.json(
        { error: 'Preset not found.' },
        { status: 404 }
      );
    }

    // ── Compute authoritative credit cost (same formula as route.ts) ─────────
    const creditCost = computeCreditCost(
      preset.preferred_model,
      validated.resolutionLevel,
      validated.aspectRatio
    );

    return NextResponse.json({
      credit_cost: creditCost,
    });

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('[Estimate] Error:', msg);
    return NextResponse.json({ error: 'Failed to estimate credit cost.' }, { status: 500 });
  }
}
