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
import type { AspectRatio, ResolutionLevel } from '@/lib/constants/resolutions';
import { RESOLUTIONS } from '@/lib/constants/resolutions';
import {
  getModelCreditCost,
  computeCreditCost,
  MIN_CREDIT_COST,
  FREE_TIER_BLOCKED_MODELS,
  BLOCKED_AT_4K_MODELS,
} from '@/lib/constants/pricing';

// ─── R2 Client ────────────────────────────────────────────────────────────────
const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

// ─── Global Limits ────────────────────────────────────────────────────────────
const R2_STORAGE_CEILING_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB
const R2_REQUEST_LIMIT         = 999_999;
const R2_MAX_FILE_SIZE         = 20 * 1024 * 1024;          // 20 MB

// Credit cost and security constants are imported from lib/constants/pricing.ts
// Do NOT add a local MODEL_COST_TABLE — use getModelCreditCost() from the import above.

// ─── Soft Throttle ────────────────────────────────────────────────────────────
async function checkSoftThrottle(userId: string): Promise<boolean> {
  const oneHourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
  const { count } = await supabaseAdmin
    .from('generations')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', oneHourAgo);
  return (count ?? 0) > 10;
}

// ─── §7 Cleanup: delete upload from R2 after generation ──────────────────────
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

// ═════════════════════════════════════════════════════════════════════════════
// POST /api/generate
//
// §8 API Contract — ONLY accepts from client:
//   { preset_id, image_url, quality, aspect_ratio }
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

    // ── Parse request — strict contract ────────────────────────────────────
    const body = await req.json();

    // Support both preset_id (new) and preset/imageBase64 (legacy)
    const presetId    = body.preset_id ?? null;
    const presetName  = body.preset    ?? null;
    const imageBase64 = body.image_url ?? body.imageBase64 ?? null;
    const quality     = String(body.quality      ?? 'standard').toLowerCase();
    const aspectRatio = String(body.aspect_ratio ?? '1:1');

    if (!imageBase64) {
      return NextResponse.json({ error: 'image_url is required' }, { status: 400 });
    }
    if (!presetId && !presetName) {
      return NextResponse.json({ error: 'preset_id is required' }, { status: 400 });
    }


    // ══════════════════════════════════════════════════════════════════════
    // §3 PROMPT PROTECTION — Fetch from Supabase backend only.
    // The prompt is NEVER returned to the client in any response.
    // ══════════════════════════════════════════════════════════════════════
    let presetQuery = supabaseAdmin
      .from('presets')
      .select('id, name, slug, category, prompt, preferred_model, fallback_models')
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

    // §4 — Human-defined model selection from preset
    const primaryModel   = preset.preferred_model ?? 'gemini-2.5-flash';
    const fallbackModels: string[] = preset.fallback_models ?? ['gemini-2.5-flash'];

    // §3 — Hidden prompt used ONLY internally for AI execution
    const hiddenPrompt = preset.prompt ?? '';

    // ── Resolve resolution level from quality selection ───────────────────
    // qualityLevel used both for security gates and credit calculation
    const qualityLevel =
      quality === 'ultra' ? 'ultra'
      : (quality === 'hd' || quality === 'high') ? 'hd'
      : 'standard';

    const resolutionLevel = qualityLevel === 'ultra' ? '4K' : qualityLevel === 'hd' ? '2K' : '1K';

    // ── Dynamic credit cost (model × resolution × aspect ratio) ──────────────
    const creditCost = computeCreditCost(primaryModel, resolutionLevel, aspectRatio);

    // ── Credit & subscription check ────────────────────────────────────────
    const { data: subData } = await supabaseAdmin
      .from('user_subscriptions')
      .select('credits_used, credits_limit, plan, status')
      .eq('user_id', userId)
      .single();

    const userPlan         = subData?.plan ?? 'free';
    const isFreeUser       = userPlan === 'free';
    const creditsAvailable = (subData?.credits_limit ?? 0) - (subData?.credits_used ?? 0);

    // ── STEP 5: Security gates (enforce in this exact order) ──────────────────

    // Gate 1: Free user + premium model
    if (isFreeUser && FREE_TIER_BLOCKED_MODELS.has(primaryModel)) {
      return NextResponse.json(
        {
          error:       'model_not_available',
          message:     'This preset requires a paid subscription.',
          upgrade_url: '/pricing',
        },
        { status: 403 }
      );
    }

    // Gate 2: 4K resolution + blocked model — FREE USERS ONLY
    // Paid users may use any model at any resolution; credits are the limiter.
    if (isFreeUser && qualityLevel === 'ultra' && BLOCKED_AT_4K_MODELS.has(primaryModel)) {
      return NextResponse.json(
        {
          error:   'resolution_not_available',
          message: '4K resolution is not available for this preset on the free tier.',
          upgrade_url: '/pricing',
        },
        { status: 403 }
      );
    }

    // Gate 3: Free user attempting 4K
    if (isFreeUser && qualityLevel === 'ultra') {
      return NextResponse.json(
        {
          error:       'resolution_not_available',
          message:     '4K Ultra resolution requires a paid subscription.',
          upgrade_url: '/pricing',
        },
        { status: 403 }
      );
    }

    // Gate 4: Free tier daily cap (2 generations/day)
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
          error:       'daily_limit_reached',
          message:     'Free tier allows 2 generations per day. Upgrade to continue.',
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

    const isThrottled = await checkSoftThrottle(userId);

    // ── Global usage limits ────────────────────────────────────────────────
    const { data: globalUsage } = await supabaseAdmin
      .from('global_usage')
      .select('total_requests')
      .eq('id', 1)
      .single();

    if ((globalUsage?.total_requests ?? 0) >= R2_REQUEST_LIMIT) {
      return NextResponse.json({
        error: 'request_limit_reached_global',
        message: 'Global request limit reached. Please try again later.',
      }, { status: 429 });
    }

    const { data: storageData } = await supabaseAdmin.rpc('get_total_storage_usage');
    if ((storageData ?? 0) >= R2_STORAGE_CEILING_BYTES) {
      return NextResponse.json({
        error: 'storage_limit_reached_global',
        message: 'Global storage limit reached.',
      }, { status: 507 });
    }

    // ── Create pending generation record ───────────────────────────────────
    // prompt column stores an opaque token — NOT the actual hidden prompt
    const { data: genRecord, error: genError } = await supabaseAdmin
      .from('generations')
      .insert({
        user_id:       userId,
        prompt:        `[PRESET:${preset.slug}]`,
        preset:        preset.name,
        status:        'pending',
        model_id:      primaryModel,
        model_name:    primaryModel,
        model_version: 'v1',
        resolution:    (() => { const d = RESOLUTIONS[resolutionLevel as keyof typeof RESOLUTIONS]?.[aspectRatio as keyof typeof RESOLUTIONS['1K']]; return d ? `${d.w}x${d.h}` : resolutionLevel; })(),
        quality_level: qualityLevel,
        credits_used:  creditCost,
        retry_count:   0,
      })
      .select('id')
      .single();

    if (genError || !genRecord) {
      console.error('[Generate] Failed to create generation record:', genError);
      return NextResponse.json({ error: 'Failed to create generation record' }, { status: 500 });
    }

    const generationId = genRecord.id;

    // ── Deduct credits BEFORE AI (prevents TOCTOU race) ───────────────────
    const { data: deductResult, error: deductError } = await supabaseAdmin.rpc(
      'deduct_credits',
      {
        uid:               userId,
        amount:            creditCost,
        p_description:     `Generation (${preset.name}) — ${qualityLevel} quality`,
        p_stripe_event_id: null,
      }
    );

    if (deductError || !deductResult?.success) {
      console.warn('[Generate] Credit pre-deduction failed:', deductError || deductResult);
      await supabaseAdmin
        .from('generations')
        .update({ status: 'failed', error_message: 'Insufficient credits at deduction time' })
        .eq('id', generationId);

      return NextResponse.json({
        error:             'insufficient_credits',
        message:           'Your credits were just used by a concurrent request. Please check your balance.',
        credits_available: deductResult?.available ?? 0,
      }, { status: 402 });
    }

    // ══════════════════════════════════════════════════════════════════════
    // §3 AI EXECUTION — hiddenPrompt applied INTERNALLY only.
    // This value is NEVER present in any API response or log accessible to users.
    // ══════════════════════════════════════════════════════════════════════
    let outputBuffer: Buffer;
    let outputMimeType = 'image/webp';
    let uploadR2Key: string | null = null;
    let aiResult: RouterOutput;

    try {
      // ── STEP 9: Upload reference image to R2 temp path ─────────────────────
      const imageData   = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      const mimeMatch   = imageBase64.match(/^data:(image\/[a-zA-Z+]+);base64,/);
      const detectedMimeType = mimeMatch?.[1] ?? 'image/jpeg';
      const inputBuffer = Buffer.from(imageData, 'base64');
      uploadR2Key = `uploads/${userId}/${generationId}/input.jpg`;

      await r2.send(new PutObjectCommand({
        Bucket:      process.env.R2_BUCKET_NAME!,
        Key:         uploadR2Key,
        Body:        inputBuffer,
        ContentType: 'image/jpeg',
        CacheControl: 'no-store, no-cache, private',
      }));

      await supabaseAdmin
        .from('generations')
        .update({ r2_upload_path: uploadR2Key })
        .eq('id', generationId);

      // ── STEP 10: Call AI model via model router ────────────────────────────
      // routeToModel is the ONLY function called for AI execution.
      // hidden_prompt (systemPrompt) is NEVER returned to the client.
      const resolution: ResolutionLevel = resolutionLevel as ResolutionLevel;

      const safeAspectRatio: AspectRatio =
        (['1:1','16:9','4:3','9:16','3:4','3:2','2:3','21:9','4:5'] as AspectRatio[]).includes(aspectRatio as AspectRatio)
          ? (aspectRatio as AspectRatio)
          : '1:1';

      aiResult = await routeToModel({
        preferredModel:         primaryModel,
        fallbackModels:         fallbackModels,
        systemPrompt:           hiddenPrompt || `High-end professional photography in the style of "${preset.name}".`,
        aspectRatio:            safeAspectRatio,
        resolution,
        referenceImageBase64:   imageData,
        referenceImageMimeType: detectedMimeType,
      });

      outputBuffer   = Buffer.from(aiResult.imageBase64, 'base64');
      outputMimeType = aiResult.mimeType;

      // ── STEP 10b: Resize to target dimensions ─────────────────────────────
      // Gemini models output at their native resolution (~1024px) regardless of
      // text instructions. We use sharp to resize server-side to the exact
      // dimensions the user selected (aspect ratio + quality tier).
      const targetDims = RESOLUTIONS[resolution]?.[safeAspectRatio];
      if (targetDims) {
        outputBuffer = await sharp(outputBuffer)
          .resize(targetDims.w, targetDims.h, {
            fit: 'cover',           // crop to fill the exact frame
            position: 'centre',     // keep the subject centred
            kernel: sharp.kernel.lanczos3, // high-quality upscale
          })
          .jpeg({ quality: 95 })   // JPEG at 95% — smaller than PNG, retains quality
          .toBuffer();
        outputMimeType = 'image/jpeg';
      }

    } catch (aiError: unknown) {
      const msg = aiError instanceof Error ? aiError.message : 'AI processing failed';
      console.error('[Generate] AI routing error:', msg);

      // Delete uploaded input on failure
      if (uploadR2Key) await deleteUploadFromR2(uploadR2Key);

      // ── STEP 10 (error): Refund credits on AI failure ──────────────────────
      await supabaseAdmin.rpc('grant_credits', {
        uid:               userId,
        amount:            creditCost,
        grant_type:        'adjustment',
        p_description:     `Credit refund — AI failure (${preset.name})`,
        p_stripe_event_id: null,
      });

      const { data: currentGen } = await supabaseAdmin
        .from('generations')
        .select('retry_count')
        .eq('id', generationId)
        .single();

      const retryCount = (currentGen?.retry_count ?? 0) + 1;
      await supabaseAdmin
        .from('generations')
        .update({
          status:        retryCount >= 3 ? 'failed' : 'pending',
          error_message: msg,
          retry_count:   retryCount,
        })
        .eq('id', generationId);

      return NextResponse.json(
        { error: 'Generation failed. Credits have been refunded.', generation_id: generationId },
        { status: 500 }
      );
    }

    // ── Upload output to permanent R2 path ─────────────────────────────────
    const r2Key           = `generated/${userId}/${generationId}/output.webp`;
    const outputSizeBytes = outputBuffer!.byteLength;

    if (outputSizeBytes > R2_MAX_FILE_SIZE) {
      if (uploadR2Key) await deleteUploadFromR2(uploadR2Key);
      return NextResponse.json({
        error:   'output_too_large',
        message: 'Generated file exceeds 20 MB limit.',
      }, { status: 413 });
    }

    try {
      await r2.send(new PutObjectCommand({
        Bucket:      process.env.R2_BUCKET_NAME!,
        Key:         r2Key,
        Body:        outputBuffer!,
        ContentType: outputMimeType,
        CacheControl: 'public, max-age=31536000',
      }));
    } catch (r2Error: unknown) {
      const msg = r2Error instanceof Error ? r2Error.message : 'R2 upload failed';
      console.error('[Generate] R2 upload error:', msg);

      if (uploadR2Key) await deleteUploadFromR2(uploadR2Key);

      await supabaseAdmin.rpc('grant_credits', {
        uid:               userId,
        amount:            creditCost,
        grant_type:        'adjustment',
        p_description:     `Credit refund — R2 failure (${generationId})`,
        p_stripe_event_id: null,
      });

      await supabaseAdmin
        .from('generations')
        .update({ status: 'failed', error_message: `R2 upload failed: ${msg}` })
        .eq('id', generationId);

      return NextResponse.json({ error: 'Storage upload failed', message: msg }, { status: 500 });
    }

    // ── §7 CRITICAL CLEANUP — Delete input image immediately ──────────────
    // The original upload is permanently removed from R2. Only the generated
    // output remains stored. No trace of the input image is left accessible.
    if (uploadR2Key) await deleteUploadFromR2(uploadR2Key);

    // ── Finalize ───────────────────────────────────────────────────────────
    const imageUrl         = `${process.env.NEXT_PUBLIC_R2_PUBLIC_DOMAIN}/${r2Key}`;
    const processingTimeMs = Date.now() - startTime;

    // ── STEP 13: Update generation record with modelUsed ──────────────────────
    await supabaseAdmin
      .from('generations')
      .update({
        status:             'completed',
        model_used:         aiResult?.modelUsed ?? primaryModel,  // actual model used (never returned to client)
        image_url:          imageUrl,
        r2_generated_path:  r2Key,
        r2_upload_path:     null,      // cleared — input deleted
        output_size_bytes:  outputSizeBytes,
        processing_time_ms: processingTimeMs,
      })
      .eq('id', generationId);

    await supabaseAdmin.rpc('increment_global_requests');

    const creditsRemainingNow = Math.max(0, creditsAvailable - creditCost);

    // §3 — Response contains ZERO prompt, model, or preset internal data
    // image_data is the base64 data URI for immediate display.
    // image_url is the R2 permanent URL for gallery storage.
    return NextResponse.json({
      success:            true,
      generation_id:      generationId,
      image_url:          imageUrl,
      image_data:         `data:${outputMimeType};base64,${outputBuffer!.toString('base64')}`,
      credits_used:       creditCost,
      credits_remaining:  creditsRemainingNow,
      processing_time_ms: processingTimeMs,
      throttled:          isThrottled,
    });

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown server error';
    console.error('[Generate] Fatal error:', msg);
    return NextResponse.json({ error: 'Internal server error', message: msg }, { status: 500 });
  }
}
