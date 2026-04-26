/**
 * ─── lib/ai-clients/model-router.ts ──────────────────────────────────────────
 *
 * Central model router for NexTxAi — fully refactored to use the registry
 * pattern (ARCH-01 / ARCH-02).
 *
 * FLAW-02 FIX: preferred_model is always removed from the fallback list before
 *              iteration, preventing the guaranteed double-failure bug.
 *
 * CONCERN-02 FIX: Every fallback event emits a structured warning log so the
 *                 ops team has visibility into fallback frequency.
 *
 * VULN-05 FIX: userInstruction is built from validated allowlist values only
 *              (aspectLabel + qualityLabel come from validateAndResolveResolution).
 */

import { getModelClient, isModelRegistered } from './model-registry';
import type { AIModelInput, AIModelOutput } from './types';
import type { ValidatedResolution } from '../constants/resolutionMatrix';

export type RouterInput = {
  preferredModel:         string;
  fallbackModels:         string[];
  systemPrompt:           string;
  resolution:             ValidatedResolution;  // already validated — safe for interpolation
  referenceImageBase64:   string;
  referenceImageMimeType: string;
};

export type RouterOutput = AIModelOutput;

/**
 * Route a generation request through the model registry.
 * Tries preferred model first, then deduped fallbacks in order.
 *
 * FLAW-02: The preferred model is explicitly excluded from the fallback list
 * to prevent calling the same (already-failed) model twice.
 */
export async function routeToModel(input: RouterInput): Promise<RouterOutput> {
  const { resolution } = input;

  // VULN-05: Use validated labels from the allowlist — never raw user strings
  const userInstruction = [
    `Transform the reference image using the full system configuration.`,
    `Output format: ${resolution.aspectLabel} at ${resolution.width}×${resolution.height}px.`,
    `Quality tier: ${resolution.qualityLabel}.`,
    `Honour every aspect of the system instructions to produce a cohesive, high-fidelity result.`,
  ].join(' ');

  const modelInput: AIModelInput = {
    systemPrompt:  input.systemPrompt,
    userInstruction,
    imageBase64:   input.referenceImageBase64,
    mimeType:      input.referenceImageMimeType,
    width:         resolution.width,
    height:        resolution.height,
  };

  // FLAW-02 FIX: Explicitly deduplicate — preferred model is never in the fallback list
  const fallbacksToTry = input.fallbackModels.filter(
    (m) => m !== input.preferredModel
  );
  const modelsToTry = [input.preferredModel, ...fallbacksToTry];

  for (const modelId of modelsToTry) {
    if (!isModelRegistered(modelId)) {
      // CONCERN-02: Log unregistered model as a warning (ops visibility)
      console.warn(`[ModelRouter] No adapter registered for model: ${modelId}. Skipping.`, {
        preferredModel: input.preferredModel,
        skippedModel:   modelId,
      });
      continue;
    }

    try {
      const client = getModelClient(modelId);
      const result = await client.generate(modelInput);

      // CONCERN-02: Log successful fallback so ops team knows when it triggers
      if (modelId !== input.preferredModel) {
        console.warn('[ModelRouter] Fallback model succeeded', {
          preferredModel: input.preferredModel,
          fallbackModel:  modelId,
          reason:         'preferred model failed',
        });
      }

      return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);

      // CONCERN-02: Structured fallback event log
      console.error('[ModelRouter] Model failed — trying next fallback', {
        failedModel:    modelId,
        preferredModel: input.preferredModel,
        reason:         msg,
      });
    }
  }

  throw new Error('All model options exhausted. No candidate succeeded.');
}
