/**
 * ─── lib/ai-clients/model-registry.ts ────────────────────────────────────────
 *
 * ARCH-02: Central model registry — maps internal model IDs to isolated
 * adapter instances. To add a new model: create an adapter + add ONE line here.
 * No changes to model-router.ts or route.ts are needed.
 */

import type { AIModelClient } from './types';
import { GoogleGeminiClient } from './adapters/google-gemini';
import { FalAIClient } from './adapters/fal-ai';
import { SeedreamClient } from './adapters/seedream';
import { OpenAIClient } from './adapters/openai';
import { IdeogramClient } from './adapters/ideogram';

// Build registry: internalModelId → adapter instance
// Each adapter is fully isolated — no shared state between models.
const registry = new Map<string, AIModelClient>([
  // Google Gemini models
  ['lucid-origin',         new GoogleGeminiClient('lucid-origin')],
  ['nano-banana-base',     new GoogleGeminiClient('nano-banana-base')],
  ['nano-banana-pro',      new GoogleGeminiClient('nano-banana-pro')],
  ['nano-banana-2',        new GoogleGeminiClient('nano-banana-2')],
  ['gemini-2.5-flash',     new GoogleGeminiClient('gemini-2.5-flash')],
  ['gemini-2.0-flash-exp', new GoogleGeminiClient('gemini-2.0-flash-exp')],
  ['gemini-image',         new GoogleGeminiClient('gemini-image')],

  // New adapters integrated:
  ['flux-2-pro',       new FalAIClient('flux-2-pro', 'fal-ai/flux-pro/v1/image-to-image')],
  ['flux-2-ultra',     new FalAIClient('flux-2-ultra', 'fal-ai/flux-pro/v1/image-to-image')],
  ['seedream-4-5',     new SeedreamClient('seedream-4-5', 'seedream-4.5')],
  ['seedream-5-lite',  new SeedreamClient('seedream-5-lite', 'seedream-5-lite')],
  ['dall-e-3-hd',      new OpenAIClient('dall-e-3-hd', 'dall-e-3')],
  ['ideogram-3.0',     new IdeogramClient('ideogram-3.0', 'ideogram-v1')],
]);

/**
 * Retrieve a registered adapter by its internal model ID.
 * Throws a descriptive error if the model is not in the registry.
 */
export function getModelClient(internalId: string): AIModelClient {
  const client = registry.get(internalId);
  if (!client) {
    throw new Error(`[ModelRegistry] No adapter registered for model: ${internalId}`);
  }
  return client;
}

/**
 * Check if a model ID has a registered adapter.
 * Use this in the router before calling getModelClient.
 */
export function isModelRegistered(internalId: string): boolean {
  return registry.has(internalId);
}
