import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { createClient } from '@supabase/supabase-js';
import { S3Client, PutObjectCommand, HeadBucketCommand } from '@aws-sdk/client-s3';
import { authOptions } from '@/lib/auth';

// ─── Clients ────────────────────────────────────────────────────────────────
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

// ─── Plan §5: R2 Global Limits ───────────────────────────────────────────────
const R2_STORAGE_CEILING_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB
const R2_REQUEST_LIMIT = 999_999;
const R2_MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

// ─── Plan §9.1: Credit Cost Calculation ─────────────────────────────────────
const BASE_PRESET_COSTS: Record<string, number> = {
  standard: 1,   // Basic product images
  enhanced: 2,   // Better lighting & details
  advanced: 3,   // Complex scenes
  premium: 5,    // High-end visuals/Ad style
};

const RESOLUTION_MULTIPLIERS: Record<string, number> = {
  '1024x1024': 1.0,  // Standard (1K)
  '2048x2048': 1.5,  // Medium (High)
  '4096x4096': 2.5,  // High (Ultra)
};

const MODEL_MULTIPLIERS: Record<string, number> = {
  'gemini-2.0-flash-exp': 1.0,  // Basic
  'gemini-2.0-pro': 1.3,         // Standard
  'gemini-2.5-pro': 2.0,         // Advanced
};

// Preset category mapping (preset name → category)
const PRESET_CATEGORIES: Record<string, string> = {
  'Studio Pro': 'standard',
  'Marble Elegance': 'standard',
  'Sunset Golden': 'enhanced',
  'Outdoor Life': 'enhanced',
  'Gradient Pop': 'enhanced',
  'Ice & Frost': 'advanced',
  'Minimalist': 'standard',
  'Vintage Film': 'enhanced',
  'Botanical Garden': 'advanced',
  'Luxury Editorial': 'premium',
  'Urban Street': 'enhanced',
  'Neon City': 'advanced',
  'Clean White': 'standard',
  'Natural Light': 'standard',
  'Dark Drama': 'advanced',
  'Holographic': 'premium',
};

function calculateCreditCost(
  presetName: string,
  resolution: string,
  modelId: string
): number {
  const category = PRESET_CATEGORIES[presetName] ?? 'standard';
  const baseCost = BASE_PRESET_COSTS[category] ?? 1;
  const resMult = RESOLUTION_MULTIPLIERS[resolution] ?? 1.0;
  const modelMult = MODEL_MULTIPLIERS[modelId] ?? 1.0;
  return Math.ceil(baseCost * resMult * modelMult);
}

// ─── Model Selection (Plan §10.1) ────────────────────────────────────────────
function selectModel(presetName: string, qualityLevel: string): { id: string; name: string; version: string } {
  const category = PRESET_CATEGORIES[presetName] ?? 'standard';

  // Premium preset or Ultra quality → advanced model
  if (category === 'premium' || qualityLevel === 'ultra') {
    return { id: 'gemini-2.0-pro', name: 'Gemini 2.0 Pro', version: 'v2.0-pro' };
  }
  // Advanced preset or HD quality → standard model
  if (category === 'advanced' || qualityLevel === 'hd') {
    return { id: 'gemini-2.0-flash-exp', name: 'Gemini 2.0 Flash', version: 'v2.0-flash' };
  }
  // Standard/Enhanced → basic model
  return { id: 'gemini-2.0-flash-exp', name: 'Gemini 2.0 Flash', version: 'v2.0-flash' };
}

// ─── Soft Throttle Check (Plan §10.2) ───────────────────────────────────────
async function checkSoftThrottle(userId: string): Promise<boolean> {
  // Check if user generated more than 10 jobs in the last hour
  const oneHourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
  const { count } = await supabaseAdmin
    .from('generations')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', oneHourAgo);

  return (count ?? 0) > 10;
}

export async function POST(req: Request) {
  const startTime = Date.now();

  try {
    // ── Auth ───────────────────────────────────────────────────────────────
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // ── Parse request ──────────────────────────────────────────────────────
    const { imageBase64, preset, resolution, prompt } = await req.json();

    if (!imageBase64 || !preset) {
      return NextResponse.json({ error: 'Image and preset are required' }, { status: 400 });
    }

    const targetResolution = resolution || '1024x1024';
    const qualityLevel = targetResolution === '4096x4096' ? 'ultra'
      : targetResolution === '2048x2048' ? 'hd'
      : 'standard';

    // ── Get user profile ───────────────────────────────────────────────────
    const { data: userProfile } = await supabaseAdmin
      .from('user_profiles')
      .select('id')
      .eq('email', session.user.email)
      .single();

    if (!userProfile) {
      return NextResponse.json({ error: 'User profile not found' }, { status: 404 });
    }
    const userId = userProfile.id;

    // ── Select model ───────────────────────────────────────────────────────
    const model = selectModel(preset, qualityLevel);
    const creditCost = calculateCreditCost(preset, targetResolution, model.id);

    // ── Check & deduct credits (Plan §10.2 Hard Enforcement) ──────────────
    const { data: subData } = await supabaseAdmin
      .from('user_subscriptions')
      .select('credits_used, credits_limit, plan, status')
      .eq('user_id', userId)
      .single();

    const isPaidUser = subData?.plan !== 'free' && subData?.status === 'active';
    const creditsAvailable = (subData?.credits_limit ?? 0) - (subData?.credits_used ?? 0);

    if (isPaidUser && creditsAvailable < creditCost) {
      return NextResponse.json({
        error: 'insufficient_credits',
        message: `This generation requires ${creditCost} credits but you only have ${creditsAvailable} remaining.`,
        credits_needed: creditCost,
        credits_available: creditsAvailable,
      }, { status: 402 });
    }

    // ── Soft throttle check ────────────────────────────────────────────────
    const isThrottled = await checkSoftThrottle(userId);
    // (throttled users can still generate, just note it for priority queuing)

    // ── R2 Global Limits Check (Plan §5) ──────────────────────────────────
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

    // Check storage (async, non-blocking)
    const { data: storageData } = await supabaseAdmin.rpc('get_total_storage_usage');
    if ((storageData ?? 0) >= R2_STORAGE_CEILING_BYTES) {
      return NextResponse.json({
        error: 'storage_limit_reached_global',
        message: 'Global storage limit reached.',
      }, { status: 507 });
    }

    // ── Create pending generation record (Plan §4 step 4) ─────────────────
    const generationPrompt = prompt || `Apply ${preset} style to this product image.`;
    const { data: genRecord, error: genError } = await supabaseAdmin
      .from('generations')
      .insert({
        user_id: userId,
        prompt: generationPrompt,
        preset: preset,
        status: 'pending',
        model_id: model.id,
        model_name: model.name,
        model_version: model.version,
        resolution: targetResolution,
        quality_level: qualityLevel,
        credits_used: creditCost,
        retry_count: 0,
      })
      .select('id')
      .single();

    if (genError || !genRecord) {
      console.error('Failed to create generation record:', genError);
      return NextResponse.json({ error: 'Failed to create generation record' }, { status: 500 });
    }

    const generationId = genRecord.id;

    // ── Execute AI Generation (Plan §4 steps 6-7) ─────────────────────────
    // Process image with Gemini — runs in same request (edge-compatible)
    let outputBuffer: Buffer;
    let outputMimeType = 'image/webp';

    try {
      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      const genAI = new GoogleGenerativeAI(process.env.NEXT_PUBLIC_GEMINI_API_KEY!);

      // Build Gemini prompt with preset context
      const aiPrompt = `You are a professional product photographer. Transform this product image using the "${preset}" photography style. 
      Maintain the exact product but enhance the background, lighting, and atmosphere to match the style. 
      The output should look like a professional advertising photo shot in a studio.
      Style instructions: ${generationPrompt}
      Quality level: ${qualityLevel}`;

      const geminiModel = genAI.getGenerativeModel({ model: model.id });

      // Decode base64 image for Gemini
      const imageData = imageBase64.replace(/^data:image\/\w+;base64,/, '');

      const result = await geminiModel.generateContent([
        {
          inlineData: {
            data: imageData,
            mimeType: 'image/jpeg',
          },
        },
        aiPrompt,
      ]);

      const response = await result.response;
      const parts = response.candidates?.[0]?.content?.parts ?? [];

      // Extract generated image from response
      const imagePart = parts.find((p: any) => p.inlineData?.mimeType?.startsWith('image/'));
      if (imagePart?.inlineData?.data) {
        outputBuffer = Buffer.from(imagePart.inlineData.data, 'base64');
        outputMimeType = imagePart.inlineData.mimeType;
      } else {
        throw new Error('Gemini did not return an image in the response');
      }
    } catch (aiError: unknown) {
      const msg = aiError instanceof Error ? aiError.message : 'AI processing failed';
      console.error('AI generation error:', msg);

      // Handle retries (Plan §14)
      const { data: currentGen } = await supabaseAdmin
        .from('generations')
        .select('retry_count')
        .eq('id', generationId)
        .single();

      const retryCount = (currentGen?.retry_count ?? 0) + 1;

      if (retryCount >= 3) {
        // Max retries exhausted → mark as failed
        await supabaseAdmin
          .from('generations')
          .update({
            status: 'failed',
            error_message: msg,
            retry_count: retryCount,
          })
          .eq('id', generationId);
      } else {
        // Reset to pending for retry
        await supabaseAdmin
          .from('generations')
          .update({
            status: 'pending',
            error_message: msg,
            retry_count: retryCount,
          })
          .eq('id', generationId);
      }

      return NextResponse.json(
        { error: 'AI processing failed', message: msg, generation_id: generationId },
        { status: 500 }
      );
    }

    // ── Upload to R2 (Plan §4 step 7) ─────────────────────────────────────
    const r2Key = `dev/${userId}/generated/${generationId}.webp`;
    const outputSizeBytes = outputBuffer.byteLength;

    if (outputSizeBytes > R2_MAX_FILE_SIZE) {
      return NextResponse.json({
        error: 'output_too_large',
        message: `Generated file size (${(outputSizeBytes / 1024 / 1024).toFixed(1)} MB) exceeds 20 MB limit.`,
      }, { status: 413 });
    }

    try {
      await r2.send(new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME!,
        Key: r2Key,
        Body: outputBuffer,
        ContentType: outputMimeType,
        CacheControl: 'public, max-age=31536000',
      }));
    } catch (r2Error: unknown) {
      const msg = r2Error instanceof Error ? r2Error.message : 'R2 upload failed';
      console.error('R2 upload error:', msg);

      await supabaseAdmin
        .from('generations')
        .update({ status: 'failed', error_message: `R2 upload failed: ${msg}` })
        .eq('id', generationId);

      return NextResponse.json({ error: 'Storage upload failed', message: msg }, { status: 500 });
    }

    // ── Build public image URL ─────────────────────────────────────────────
    const imageUrl = `${process.env.NEXT_PUBLIC_R2_PUBLIC_DOMAIN}/${r2Key}`;
    const processingTimeMs = Date.now() - startTime;

    // ── Update Supabase record to completed (Plan §4 step 8) ──────────────
    await supabaseAdmin
      .from('generations')
      .update({
        status: 'completed',
        image_url: imageUrl,
        r2_generated_path: r2Key,
        output_size_bytes: outputSizeBytes,
        processing_time_ms: processingTimeMs,
      })
      .eq('id', generationId);

    // ── Deduct credits from user subscription ─────────────────────────────
    if (isPaidUser) {
      await supabaseAdmin
        .from('user_subscriptions')
        .update({
          credits_used: (subData?.credits_used ?? 0) + creditCost,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);
    }

    // ── Increment global request counter (Plan §5) ─────────────────────────
    await supabaseAdmin.rpc('increment_global_requests');

    return NextResponse.json({
      success: true,
      generation_id: generationId,
      image_url: imageUrl,
      credits_used: creditCost,
      credits_remaining: isPaidUser ? creditsAvailable - creditCost : 0,
      processing_time_ms: processingTimeMs,
      throttled: isThrottled,
    });

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown server error';
    console.error('Generation API Error:', msg);
    return NextResponse.json({ error: 'Internal server error', message: msg }, { status: 500 });
  }
}
