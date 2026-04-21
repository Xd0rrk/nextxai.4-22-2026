/**
 * ─── model-router.ts ─────────────────────────────────────────────────────────
 *
 * Central model router for NexTxAi.
 * This is the ONLY function called from route.ts for AI execution.
 *
 * Routing logic:
 *   1. Tries preferred model first.
 *   2. On failure, walks fallback_models[] in order.
 *   3. Dispatches to the correct provider client based on model ID set.
 *   4. Records which model was actually used (modelUsed) for the DB audit trail.
 */

import { callGoogleAI, GoogleClientInput } from './google-client';
import { GOOGLE_MODEL_IDS } from '../constants/pricing';
import { RESOLUTIONS, ResolutionLevel, AspectRatio } from '../constants/resolutions';

export type RouterInput = {
  preferredModel: string;
  fallbackModels: string[];
  systemPrompt: string;
  aspectRatio: AspectRatio;
  resolution: ResolutionLevel;
  referenceImageBase64: string;
  referenceImageMimeType: string;
};

export type RouterOutput = {
  imageBase64: string;
  mimeType: string;
  modelUsed: string;  // record this in the generations table
};

export async function routeToModel(input: RouterInput): Promise<RouterOutput> {
  const dims = RESOLUTIONS[input.resolution]?.[input.aspectRatio];
  if (!dims) {
    throw new Error(
      `Invalid resolution/aspect ratio combination: ${input.resolution} / ${input.aspectRatio}`
    );
  }

  const candidates = [input.preferredModel, ...input.fallbackModels];

  for (const modelId of candidates) {
    try {
      // ── Build unified instruction from ALL user inputs ──────────────────────
      // All four inputs (reference image, aspect ratio, resolution tier, and
      // system prompt) are bound into a single payload sent as one API call.
      // Nothing is deferred or treated as a separate step.
      const ASPECT_LABELS: Record<string, string> = {
        '1:1':  'square (1:1)',
        '16:9': 'widescreen landscape (16:9)',
        '9:16': 'vertical portrait (9:16)',
        '4:3':  'classic landscape (4:3)',
        '3:4':  'classic portrait (3:4)',
        '3:2':  'standard landscape (3:2)',
        '2:3':  'portrait (2:3)',
        '21:9': 'cinematic ultrawide (21:9)',
        '4:5':  'social portrait (4:5)',
      };
      const QUALITY_LABELS: Record<string, string> = {
        '1K': 'Standard',
        '2K': 'High',
        '4K': 'Ultra (Pro)',
      };
      const aspectLabel  = ASPECT_LABELS[input.aspectRatio]  ?? input.aspectRatio;
      const qualityLabel = QUALITY_LABELS[input.resolution]  ?? input.resolution;

      const payload: GoogleClientInput = {
        internalModelId: modelId,
        systemPrompt: input.systemPrompt,
        userInstruction: [
          `Transform the reference image using the full system configuration.`,
          `Output format: ${aspectLabel} at ${dims.w}×${dims.h}px.`,
          `Quality tier: ${qualityLabel}.`,
          `Honour every aspect of the system instructions to produce a cohesive, high-fidelity result.`,
        ].join(' '),
        referenceImageBase64: input.referenceImageBase64,
        referenceImageMimeType: input.referenceImageMimeType,
        width: dims.w,
        height: dims.h,
      };

      if (GOOGLE_MODEL_IDS.has(modelId)) {
        const result = await callGoogleAI(payload);
        return { ...result, modelUsed: modelId };
      }

      // Add other provider clients here as they are integrated:
      // if (FLUX_MODEL_IDS.has(modelId)) { ... }
      // if (IDEOGRAM_MODEL_IDS.has(modelId)) { ... }
      // if (DALLE_MODEL_IDS.has(modelId)) { ... }

      console.warn(`[ModelRouter] No client registered for model: ${modelId}. Trying fallback.`);
    } catch (err) {
      console.error(`[ModelRouter] ${modelId} failed:`, err);
      // Continue to next fallback candidate
    }
  }

  throw new Error('All model options exhausted. No candidate succeeded.');
}
