import { inngest } from "./client";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import sharp from 'sharp';
import { routeToModel } from '@/lib/ai-clients/model-router';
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

/**
 * ARCH-04: Inngest background function for AI Generation.
 * This function handles the long-running parts of the generation process
 * to avoid HTTP timeouts (30s on Vercel Pro, 10s on Free).
 */
export const processGeneration = inngest.createFunction(
  { 
    id: "process-generation", 
    name: "Process AI Generation",
    retries: 2, // Allow a few retries for network errors
  },
  { event: "app/generation.requested" },
  async ({ event, step }) => {
    const { 
      userId, 
      generationId, 
      presetId, 
      imageBase64, 
      mimeType, 
      quality, 
      aspectRatio, 
      resolution, 
      systemPrompt 
    } = event.data;

    // 1. Content Moderation (VULN-06)
    const moderationResult = await step.run("content-moderation", async () => {
      try {
        await moderateImage(imageBase64);
        return { success: true };
      } catch (err) {
        if (err instanceof ModerationError) {
          return { success: false, error: err.message, type: 'moderation' };
        }
        throw err; // Retryable network error
      }
    });

    if (!moderationResult.success) {
      await step.run("handle-moderation-failure", async () => {
        await supabaseAdmin
          .from('generations')
          .update({
            status: 'failed',
            error_message: moderationResult.error || 'Content rejected by safety filters.',
          })
          .eq('id', generationId);
        
        await supabaseAdmin.rpc('release_credit_reservation', {
          uid: userId,
          amount: event.data.creditCost,
        });
      });
      return { status: "failed", reason: "moderation" };
    }

    // 2. AI Model Execution (Registry-based)
    const aiResult = await step.run("call-ai-model", async () => {
      try {
        const result = await routeToModel({
          preferredModel: presetId, // router expects object or string? check routeToModel
          fallbackModels: event.data.fallbackModels,
          systemPrompt,
          userInstruction: `Generate a high-quality ${quality} image with a ${aspectRatio} aspect ratio.`,
          referenceImageBase64: imageBase64,
          referenceImageMimeType: mimeType,
          resolution: event.data.resolution,
        });
        return { success: true, ...result };
      } catch (err: any) {
        return { success: false, error: err.message || 'AI service failure' };
      }
    });

    if (!aiResult.success) {
      await step.run("handle-ai-failure", async () => {
        await supabaseAdmin
          .from('generations')
          .update({
            status: 'failed',
            error_message: aiResult.error,
          })
          .eq('id', generationId);
        
        await supabaseAdmin.rpc('release_credit_reservation', {
          uid: userId,
          amount: event.data.creditCost,
        });
      });
      return { status: "failed", reason: "ai_error" };
    }

    // 3. Post-Processing & Storage
    const storageResult = await step.run("process-and-store", async () => {
      try {
        const outputBuffer = Buffer.from(aiResult.imageBase64, 'base64');
        
        // FLAW-01: Standardize to WebP 85%
        const webpBuffer = await sharp(outputBuffer)
          .resize(event.data.resolution.width, event.data.resolution.height, {
            fit: 'cover',
            position: 'centre',
          })
          .webp({ quality: 85 })
          .toBuffer();

        const r2Key = `generated/${userId}/${generationId}/output.webp`;
        await r2.send(new PutObjectCommand({
          Bucket:      process.env.R2_BUCKET_NAME!,
          Key:         r2Key,
          Body:        webpBuffer,
          ContentType: 'image/webp',
        }));

        const imageUrl = `${process.env.NEXT_PUBLIC_APP_URL}/api/image/${generationId}`;

        await supabaseAdmin
          .from('generations')
          .update({
            status: 'completed',
            image_url: imageUrl,
            file_size: webpBuffer.length,
          })
          .eq('id', generationId);

        // 5. Confirm Credits (FLAW-03)
        await supabaseAdmin.rpc('confirm_credit_reservation', {
          uid: userId,
          amount: event.data.creditCost,
        });

        return { success: true, imageUrl };
      } catch (err: any) {
        logError(err, { userId, generationId, step: 'storage' });
        return { success: false, error: 'Storage or processing failure' };
      }
    });

    if (!storageResult.success) {
      await step.run("handle-storage-failure", async () => {
        await supabaseAdmin
          .from('generations')
          .update({
            status: 'failed',
            error_message: storageResult.error,
          })
          .eq('id', generationId);
        
        await supabaseAdmin.rpc('release_credit_reservation', {
          uid: userId,
          amount: event.data.creditCost,
        });
      });
      return { status: "failed", reason: "storage_error" };
    }

    return { status: "completed", imageUrl: storageResult.imageUrl };
  }
);
