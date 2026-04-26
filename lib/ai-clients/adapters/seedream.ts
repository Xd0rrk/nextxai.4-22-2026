/**
 * ─── lib/ai-clients/adapters/seedream.ts ────────────────────────────────────
 *
 * ARCH-01: Isolated adapter for Seedream AI models.
 * Implements AIModelClient — fully self-contained.
 */

import type { AIModelClient, AIModelInput, AIModelOutput } from '../types';

export class SeedreamClient implements AIModelClient {
  readonly modelId: string;
  private readonly seedreamModelId: string;

  constructor(internalId: string, seedreamModelId: string) {
    this.modelId = internalId;
    this.seedreamModelId = seedreamModelId;
  }

  async generate(input: AIModelInput): Promise<AIModelOutput> {
    const apiKey = process.env.SEEDREAM_API_KEY;
    if (!apiKey) {
      console.error('[Seedream] SEEDREAM_API_KEY is not configured');
      throw new Error('AI service configuration error');
    }

    const requestBody = {
      model: this.seedreamModelId,
      prompt: `${input.systemPrompt}\n\n${input.userInstruction}`,
      image: input.imageBase64,
      image_mime_type: input.mimeType,
      resolution: {
        width: input.width,
        height: input.height,
      },
    };

    let res: Response;
    try {
      res = await fetch('https://api.seedream.ai/v1/generate', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });
    } catch (err) {
      console.error(`[Seedream] Network error (${this.modelId}):`, err);
      throw new Error('AI service unreachable');
    }

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[Seedream] API error (${this.modelId}):`, res.status, errText);
      throw new Error('AI service returned an error');
    }

    const json = await res.json();
    
    // Seedream returns base64 directly in the output object
    const imageBase64 = json.output?.image;
    const mimeType = json.output?.mime_type ?? 'image/webp';

    if (!imageBase64) {
      console.error(`[Seedream] Unexpected response structure (${this.modelId}):`, JSON.stringify(json));
      throw new Error('AI service returned an unexpected format');
    }

    return {
      imageBase64,
      mimeType,
      modelUsed: this.modelId,
    };
  }
}
