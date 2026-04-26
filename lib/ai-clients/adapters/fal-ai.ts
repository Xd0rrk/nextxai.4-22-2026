/**
 * ─── lib/ai-clients/adapters/fal-ai.ts ───────────────────────────────────────
 *
 * ARCH-01: Isolated adapter for Fal.ai models (Flux).
 * Implements AIModelClient — fully self-contained.
 */

import type { AIModelClient, AIModelInput, AIModelOutput } from '../types';

export class FalAIClient implements AIModelClient {
  readonly modelId: string;
  private readonly falModelId: string;

  constructor(internalId: string, falModelId: string) {
    this.modelId = internalId;
    this.falModelId = falModelId;
  }

  async generate(input: AIModelInput): Promise<AIModelOutput> {
    const apiKey = process.env.FAL_API_KEY;
    if (!apiKey) {
      console.error('[FalAI] FAL_API_KEY is not configured');
      throw new Error('AI service configuration error');
    }

    // Fal.ai expects a data-URI or a public URL.
    // We provide a data-URI constructed from the base64 input.
    const requestBody = {
      image_url: `data:${input.mimeType};base64,${input.imageBase64}`,
      prompt: `${input.systemPrompt}\n\n${input.userInstruction}`,
      image_size: {
        width: input.width,
        height: input.height,
      },
      sync_mode: true,
      strength: 0.85, // Standard strength for image-to-image
      num_images: 1,
    };

    let res: Response;
    try {
      res = await fetch(`https://fal.run/${this.falModelId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Key ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });
    } catch (err) {
      console.error(`[FalAI] Network error (${this.modelId}):`, err);
      throw new Error('AI service unreachable');
    }

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[FalAI] API error (${this.modelId}):`, res.status, errText);
      throw new Error('AI service returned an error');
    }

    const json = await res.json();
    const outputImage = json.images?.[0];

    if (!outputImage?.url) {
      console.error(`[FalAI] No image in response (${this.modelId}):`, JSON.stringify(json));
      throw new Error('AI service returned an unexpected format');
    }

    // Fal.ai returns a hosted URL. To maintain compatibility with our 
    // sharp-based processing pipeline, we download the image back to base64.
    let imageBase64 = '';
    let mimeType = 'image/webp';

    try {
      const imageRes = await fetch(outputImage.url);
      if (!imageRes.ok) throw new Error('Failed to download generated image');
      
      const arrayBuffer = await imageRes.arrayBuffer();
      imageBase64 = Buffer.from(arrayBuffer).toString('base64');
      mimeType = imageRes.headers.get('content-type') ?? 'image/webp';
    } catch (err) {
      console.error(`[FalAI] Download error (${this.modelId}):`, err);
      throw new Error('Failed to retrieve generated asset');
    }

    return {
      imageBase64,
      mimeType,
      modelUsed: this.modelId,
    };
  }
}
