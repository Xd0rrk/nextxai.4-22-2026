/**
 * ─── lib/ai-clients/adapters/ideogram.ts ────────────────────────────────────
 *
 * ARCH-01: Isolated adapter for Ideogram AI models.
 * Implements AIModelClient.
 */

import type { AIModelClient, AIModelInput, AIModelOutput } from '../types';

export class IdeogramClient implements AIModelClient {
  readonly modelId: string;
  private readonly ideogramModelId: string;

  constructor(internalId: string, ideogramModelId: string) {
    this.modelId = internalId;
    this.ideogramModelId = ideogramModelId;
  }

  async generate(input: AIModelInput): Promise<AIModelOutput> {
    const apiKey = process.env.IDEOGRAM_API_KEY;
    if (!apiKey) {
      console.error('[Ideogram] IDEOGRAM_API_KEY is not configured');
      throw new Error('AI service configuration error');
    }

    // Ideogram v1 / remixed flow
    const requestBody = {
      image_request: {
        model: this.ideogramModelId,
        prompt: `${input.systemPrompt}\n\n${input.userInstruction}`,
        aspect_ratio: `${input.width}:${input.height}`, // Simplification
        magic_prompt_option: 'AUTO',
      }
    };

    let res: Response;
    try {
      res = await fetch('https://api.ideogram.ai/generate', {
        method: 'POST',
        headers: {
          'Api-Key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });
    } catch (err) {
      console.error(`[Ideogram] Network error (${this.modelId}):`, err);
      throw new Error('AI service unreachable');
    }

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[Ideogram] API error (${this.modelId}):`, res.status, errText);
      throw new Error('AI service returned an error');
    }

    const json = await res.json();
    const outputImageUrl = json.data?.[0]?.url;

    if (!outputImageUrl) {
      console.error(`[Ideogram] No image in response (${this.modelId}):`, JSON.stringify(json));
      throw new Error('AI service returned an unexpected format');
    }

    // Ideogram returns a URL, we download it to base64 for our pipeline
    let imageBase64 = '';
    try {
      const imageRes = await fetch(outputImageUrl);
      const arrayBuffer = await imageRes.arrayBuffer();
      imageBase64 = Buffer.from(arrayBuffer).toString('base64');
    } catch (err) {
      throw new Error('Failed to download generated asset from Ideogram');
    }

    return {
      imageBase64,
      mimeType: 'image/webp',
      modelUsed: this.modelId,
    };
  }
}
