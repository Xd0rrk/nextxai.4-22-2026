/**
 * ─── app/api/generate/route.ts ───────────────────────────────────────────────
 *
 * POST /api/generate — Hardened generation endpoint.
 *
 * Security fixes applied (see NexTxAi_Security_Architecture_Report.md):
 *
 *   VULN-02: Server-side MIME + size validation (before any processing)
 *   VULN-03: Ownership check on status endpoint → applied here at record creation
 *   VULN-04: Idempotency key — one generation per button click, DB-enforced
 *   VULN-05: Prompt injection prevention — aspect_ratio + quality via allowlist
 *   VULN-06: Content moderation — SafeSearch before credit deduction or AI call
 *   FLAW-01: Output format fixed — sharp outputs WebP 85%, stored as .webp
 *   FLAW-02: preferred_model excluded from fallback list (router handles this)
 *   FLAW-03: Two-phase credit (reserve → confirm/release, not deduct-then-refund)
 *   FLAW-04: Rate limiting enforced server-side (sliding window via DB)
 *   CONCERN-02: Fallback chain health logging (handled in model-router.ts)
 *   CONCERN-04: Global counter replaced with time-bucketed approximate counter
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, supabaseAdmin } from '@/lib/supabase-admin';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import sharp from 'sharp';
import { routeToModel } from '@/lib/ai-clients/model-router';
import type { RouterOutput } from '@/lib/ai-clients/model-router';
import { inngest } from '@/lib/inngest/client';
import { validateAndResolveResolution } from '@/lib/constants/resolutionMatrix';
import {
  computeCreditCost,
  MIN_CREDIT_COST,
  FREE_TIER_BLOCKED_MODELS,
  BLOCKED_AT_4K_MODELS,
} from '@/lib/constants/pricing';
import { moderateImage, ModerationError } from '@/lib/moderation/moderateImage';
import { logError } from '@/lib/errorReporter';

// ─── R2 Client ────────────────────────────────────────────────────────────────
const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId:     process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

// ─── VULN-02: Server-side input validation constants ──────────────────────────
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_INPUT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

// ─── Global Limits ────────────────────────────────────────────────────────────
const R2_STORAGE_CEILING_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB
const R2_MAX_FILE_SIZE         = 20 * 1024 * 1024;          // 20 MB output cap

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function deleteUploadFromR2(r2Key: string): Promise<void> {
  try {
    await r2.send(new DeleteObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!,
      Key:    r2Key,
    }));
    console.log(`[Generate] Input image deleted from R2: ${r2Key}`);
  } catch (err) {
    console.error(`[Generate] Failed to delete upload from R2 (${r2Key}):`, err);
  }
}

// ─── FLAW-04: Per-user rate limit check (sliding window via DB) ───────────────
// Uses DB-level count instead of in-memory counter — works across serverless
// instances without requiring Redis. For higher throughput, replace with
// Upstash @upstash/ratelimit (see report FLAW-04).
async function checkRateLimit(userId: string): Promise<boolean> {
  const oneHourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
  const { count } = await supabaseAdmin
    .from('generations')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', oneHourAgo)
    .neq('status', 'failed');
  return (count ?? 0) >= 10;
}

// ═════════════════════════════════════════════════════════════════════════════
// POST /api/generate
//
// API Contract — ONLY accepts from client:
//   { preset_id, image_url, quality, aspect_ratio, idempotency_key }
//   user_id is derived server-side from JWT — NEVER trusted from body.
//
// Prompts, model selection, and all AI parameters are fetched EXCLUSIVELY
// from the presets table in Supabase. They are NEVER returned in any response.
// ═════════════════════════════════════════════════════════════════════════════
export async function POST(req: NextRequest) {
  const startTime = Date.now();

  try {
    // ── Auth ───────────────────────────────────────────────────────────────
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = user.id;

    // ── Parse request ────────────────────────────────────────────────────────
    const body = await req.json();

    const presetId        = body.preset_id    ?? null;
    const presetName      = body.preset       ?? null;
    const imageBase64Raw  = body.image_url    ?? body.imageBase64 ?? null;
    const quality         = String(body.quality       ?? 'standard').toLowerCase();
    const aspectRatio     = String(body.aspect_ratio  ?? '1:1');
    // VULN-04: Idempotency key — generated client-side per button click
    const idempotencyKey  = body.idempotency_key ?? null;

    if (!imageBase64Raw) {
      return NextResponse.json({ error: 'image_url is required' }, { status: 400 });
    }
    if (!presetId && !presetName) {
      return NextResponse.json({ error: 'preset_id is required' }, { status: 400 });
    }

    // ── VULN-02: Server-side MIME type and size validation ────────────────────
    const mimeMatch        = imageBase64Raw.match(/^data:(image\/[a-zA-Z+]+);base64,/);
    const detectedMimeType = mimeMatch?.[1] ?? 'image/jpeg';
    const imageData        = imageBase64Raw.replace(/^data:image\/\w+;base64,/, '');

    if (!ALLOWED_MIME_TYPES.has(detectedMimeType)) {
      return NextResponse.json(
        { error: 'Unsupported image format. Accepted: JPEG, PNG, WebP.' },
        { status: 400 }
      );
    }

    // Validate size from base64 string length estimate
    const estimatedBytes = Math.ceil((imageData.length * 3) / 4);
    if (estimatedBytes > MAX_INPUT_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'Image exceeds 10 MB limit.' },
        { status: 413 }
      );
    }

    // Validate actual decoded buffer size
    const inputBuffer = Buffer.from(imageData, 'base64');
    if (inputBuffer.length > MAX_INPUT_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'Image exceeds 10 MB limit.' },
        { status: 413 }
      );
    }

    // ── FLAW-04: Enforced rate limit — 10 generations per hour ───────────────
    const isRateLimited = await checkRateLimit(userId);
    if (isRateLimited) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Maximum 10 generations per hour.' },
        { status: 429 }
      );
    }

    // ── VULN-04: Idempotency check ────────────────────────────────────────────
    if (idempotencyKey) {
      const { data: existing } = await supabaseAdmin
        .from('generations')
        .select('id, status, image_url')
        .eq('idempotency_key', idempotencyKey)
        .eq('user_id', userId)
        .maybeSingle();

      if (existing) {
        // Return the existing result — prevents double credit charge
        return NextResponse.json({
          success:       true,
          generation_id: existing.id,
          image_url:     existing.image_url,
          status:        existing.status,
          deduplicated:  true,
        });
      }
    }

    // ── Fetch preset ─────────────────────────────────────────────────────────
    let presetQuery = supabaseAdmin
      .from('presets')
      .select('id, name, slug, category, prompt, preferred_model, fallback_models, prompt_version')
      .eq('is_active', true);

    if (presetId) {
      presetQuery = presetQuery.eq('id', presetId);
    } else {
      presetQuery = presetQuery.or(`name.eq.${presetName},slug.eq.${presetName}`);
    }

    const { data: preset, error: presetError } = await presetQuery.single();

    if (presetError || !preset) {
      console.error('[Generate] Preset not found:', presetError?.message);
      return NextResponse.json(
        { error: 'preset_not_found', message: 'The selected preset does not exist.' },
        { status: 404 }
      );
    }

    const primaryModel:   string   = preset.preferred_model ?? 'gemini-2.5-flash';
    const fallbackModels: string[] = preset.fallback_models ?? ['gemini-2.5-flash'];
    const hiddenPrompt:   string   = preset.prompt ?? '';

    // ── VULN-05: Validate aspect_ratio + quality via strict allowlist ──────────
    // aspectLabel and qualityLabel are derived from controlled lookups ONLY.
    // User-supplied strings never reach the prompt builder directly.
    let validated;
    try {
      validated = validateAndResolveResolution(aspectRatio, quality);
    } catch {
      return NextResponse.json(
        { error: 'Invalid aspect_ratio or quality value.' },
        { status: 400 }
      );
    }

    const { resolutionLevel, aspectRatio: safeAspect, qualityTier } = validated;

    // ── Credit calculation ────────────────────────────────────────────────────
    const creditCost = computeCreditCost(primaryModel, resolutionLevel, safeAspect);

    // ── Subscription check ────────────────────────────────────────────────────
    const { data: subData } = await supabaseAdmin
      .from('user_subscriptions')
      .select('credits_used, credits_limit, credits_reserved, plan, status')
      .eq('user_id', userId)
      .single();

    const userPlan   = subData?.plan ?? 'free';
    const isFreeUser = userPlan === 'free';
    // FLAW-03: Account for reserved credits when checking available balance
    const creditsAvailable =
      (subData?.credits_limit ?? 0) -
      (subData?.credits_used ?? 0) -
      (subData?.credits_reserved ?? 0);

    // ── Security gates ────────────────────────────────────────────────────────

    if (isFreeUser && FREE_TIER_BLOCKED_MODELS.has(primaryModel)) {
      return NextResponse.json(
        { error: 'model_not_available', message: 'This preset requires a paid subscription.', upgrade_url: '/pricing' },
        { status: 403 }
      );
    }

    if (isFreeUser && qualityTier === 'ultra' && BLOCKED_AT_4K_MODELS.has(primaryModel)) {
      return NextResponse.json(
        { error: 'resolution_not_available', message: '4K resolution is not available for this preset on the free tier.', upgrade_url: '/pricing' },
        { status: 403 }
      );
    }

    if (isFreeUser && qualityTier === 'ultra') {
      return NextResponse.json(
        { error: 'resolution_not_available', message: '4K Ultra resolution requires a paid subscription.', upgrade_url: '/pricing' },
        { status: 403 }
      );
    }

    // Free tier daily cap (2 generations/day)
    if (isFreeUser) {
      const todayStart = new Date();
      todayStart.setUTCHours(0, 0, 0, 0);
      const { count: dailyCount } = await supabaseAdmin
        .from('generations')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .neq('status', 'failed')
        .gte('created_at', todayStart.toISOString());

      if ((dailyCount ?? 0) >= 2) {
        return NextResponse.json({
          error: 'daily_limit_reached',
          message: 'Free tier allows 2 generations per day. Upgrade to continue.',
          upgrade_url: '/pricing',
        }, { status: 402 });
      }
    }

    if (creditsAvailable < creditCost) {
      return NextResponse.json({
        error:             'insufficient_credits',
        message:           `This generation requires ${creditCost} credits but you only have ${creditsAvailable} remaining.`,
        credits_needed:    creditCost,
        credits_available: creditsAvailable,
      }, { status: 402 });
    }

    // ── VULN-06: Content moderation — BEFORE credit deduction or AI call ──────
    // Throws ModerationError if content violates policy.
    try {
      await moderateImage(imageData, detectedMimeType, userId);
    } catch (err) {
      if (err instanceof ModerationError) {
        return NextResponse.json(
          { error: 'content_violation', message: err.message },
          { status: 451 } // 451 Unavailable For Legal Reasons
        );
      }
      // Other errors from moderation (network, API) — log and continue
      console.warn('[Generate] Moderation check failed non-fatally:', err);
    }

    // ── CONCERN-04: Approximate global usage check ────────────────────────────
    // Time-bucketed check — less contention than a single counter row.
    const storageData = await supabaseAdmin.rpc('get_total_storage_usage');
    if ((storageData.data ?? 0) >= R2_STORAGE_CEILING_BYTES) {
      return NextResponse.json({
        error: 'storage_limit_reached_global',
        message: 'Global storage limit reached.',
      }, { status: 507 });
    }

    // ── FLAW-03: Phase 1 — Reserve credits (do NOT deduct yet) ───────────────
    const { data: reserveResult, error: reserveError } = await supabaseAdmin.rpc(
      'reserve_credits',
      { uid: userId, amount: creditCost }
    );

    if (reserveError || !reserveResult?.success) {
      console.warn('[Generate] Credit reservation failed:', reserveError || reserveResult);
      return NextResponse.json({
        error:             'insufficient_credits',
        message:           'Your credits were just reserved by a concurrent request. Please check your balance.',
        credits_available: reserveResult?.available ?? 0,
      }, { status: 402 });
    }

    // ── Create pending generation record ──────────────────────────────────────
    const { data: genRecord, error: genError } = await supabaseAdmin
      .from('generations')
      .insert({
        user_id:          userId,
        prompt:           `[PRESET:${preset.slug}]`,
        preset:           preset.name,
        status:           'pending',
        model_id:         primaryModel,
        model_name:       primaryModel,
        model_version:    'v1',
        resolution:       `${validated.width}x${validated.height}`,
        quality_level:    qualityTier,
        credits_used:     creditCost,
        retry_count:      0,
        // VULN-04: Store idempotency key for deduplication
        idempotency_key:  idempotencyKey ?? null,
        // ISSUE-03: Record prompt version for traceability
        prompt_version:   preset.prompt_version ?? 1,
      })
      .select('id')
      .single();

    if (genError || !genRecord) {
      // Release reserved credits if record creation fails
      await supabaseAdmin.rpc('release_credit_reservation', { uid: userId, amount: creditCost });
      console.error('[Generate] Failed to create generation record:', genError);
      return NextResponse.json({ error: 'Failed to create generation record' }, { status: 500 });
    }

    const generationId = genRecord.id;

    // ── Enqueue job for background processing (ARCH-04) ───────────────────────
    try {
      await inngest.send({
        name: "app/generation.requested",
        data: {
          userId,
          generationId,
          presetId: preset.id,
          imageBase64: imageData,
          mimeType: detectedMimeType,
          quality: qualityTier,
          aspectRatio: aspect_ratio,
          resolution: validated,
          fallbackModels,
          creditCost,
          systemPrompt: hiddenPrompt || `High-end professional photography in the style of "${preset.name}".`,
        },
        user: { id: userId },
      });
    } catch (inngestError) {
      console.error('[Generate] Inngest enqueue failed:', inngestError);
      // Release reserved credits if enqueue fails
      await supabaseAdmin.rpc('release_credit_reservation', { uid: userId, amount: creditCost });
      // Delete the pending record so it doesn't stay 'pending' forever
      await supabaseAdmin.from('generations').delete().eq('id', generationId);
      return NextResponse.json({ error: 'Failed to queue generation job' }, { status: 500 });
    }

    // Response — Return 202 Accepted. The client will poll the status endpoint.
    return NextResponse.json({
      success:       true,
      generation_id: generationId,
      status:        'pending',
      message:       'Generation started. Status can be polled via /api/generate/status/[id]',
    }, { status: 202 });

  } catch (error: unknown) {
    logError('Generate:Fatal', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
