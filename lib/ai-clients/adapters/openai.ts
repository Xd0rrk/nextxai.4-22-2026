/**
 * ─── lib/ai-clients/adapters/openai.ts ──────────────────────────────────────
 *
 * ARCH-01: Isolated adapter for OpenAI DALL-E models.
 * Implements AIModelClient.
 */

import type { AIModelClient, AIModelInput, AIModelOutput } from '../types';

export class OpenAIClient implements AIModelClient {
  readonly modelId: string;
  private readonly openaiModelId: string;

  constructor(internalId: string, openaiModelId: string) {
    this.modelId = internalId;
    this.openaiModelId = openaiModelId;
  }

  async generate(input: AIModelInput): Promise<AIModelOutput> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.error('[OpenAI] OPENAI_API_KEY is not configured');
      throw new Error('AI service configuration error');
    }

    const requestBody = {
      model: this.openaiModelId,
      prompt: `${input.systemPrompt}\n\n${input.userInstruction}`,
      n: 1,
      size: `${input.width}x${input.height}`,
      response_format: 'b64_json',
    };

    let res: Response;
    try {
      res = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });
    } catch (err) {
      console.error(`[OpenAI] Network error (${this.modelId}):`, err);
      throw new Error('AI service unreachable');
    }

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[OpenAI] API error (${this.modelId}):`, res.status, errText);
      throw new Error('AI service returned an error');
    }

    const json = await res.json();
    const imageBase64 = json.data?.[0]?.b64_json;

    if (!imageBase64) {
      console.error(`[OpenAI] No image in response (${this.modelId}):`, JSON.stringify(json));
      throw new Error('AI service returned an unexpected format');
    }

    return {
      imageBase64,
      mimeType: 'image/png', // DALL-E 3 typically outputs PNG
      modelUsed: this.modelId,
    };
  }
}
