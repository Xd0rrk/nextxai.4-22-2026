/**
 * ─── lib/ai-clients/adapters/google-gemini.ts ────────────────────────────────
 *
 * ARCH-01: Isolated adapter for all Google Generative Language models.
 * Implements AIModelClient — fully self-contained, no shared mutable state.
 *
 * VULN-01: API key is ALWAYS in x-goog-api-key header, NEVER in URL query param.
 */

import type { AIModelClient, AIModelInput, AIModelOutput } from '../types';

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

// Internal alias → verified Google API model string (confirmed April 2026)
const GOOGLE_MODEL_API_MAP: Record<string, string> = {
  'lucid-origin':         'gemini-2.5-flash-image',
  'nano-banana-base':     'gemini-2.5-flash-image',
  'nano-banana-pro':      'gemini-3-pro-image-preview',
  'nano-banana-2':        'gemini-3.1-flash-image-preview',
  'gemini-2.5-flash':     'gemini-2.5-flash',
  'gemini-2.0-flash-exp': 'gemini-2.0-flash',
  'gemini-image':         'gemini-2.5-flash-image',
};

export class GoogleGeminiClient implements AIModelClient {
  readonly modelId: string;

  constructor(internalModelId: string) {
    this.modelId = internalModelId;
  }

  async generate(input: AIModelInput): Promise<AIModelOutput> {
    const apiKey = process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) {
      console.error('[GoogleGemini] GOOGLE_AI_API_KEY is not configured');
      throw new Error('AI service configuration error');
    }

    const apiModelString = GOOGLE_MODEL_API_MAP[this.modelId];
    if (!apiModelString) {
      console.error(`[GoogleGemini] No verified API string for model: ${this.modelId}`);
      throw new Error('Model not available');
    }

    const requestBody = {
      system_instruction: {
        parts: [{ text: input.systemPrompt }],
      },
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `${input.userInstruction} Target dimensions: ${input.width}x${input.height}px.`,
            },
            {
              inline_data: {
                mime_type: input.mimeType,
                data: input.imageBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: input.temperature ?? 0.7,
        responseModalities: ['TEXT', 'IMAGE'],
      },
    };

    let res: Response;
    try {
      // VULN-01: API key ALWAYS in header — never in URL query parameter
      res = await fetch(
        `${GEMINI_BASE_URL}/${apiModelString}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify(requestBody),
        }
      );
    } catch (err) {
      console.error('[GoogleGemini] Network error:', err);
      throw new Error('AI service unreachable');
    }

    if (!res.ok) {
      const errText = await res.text();
      console.error('[GoogleGemini] API error:', res.status, errText);
      throw new Error('AI service returned an error');
    }

    const json = await res.json();
    const parts = json?.candidates?.[0]?.content?.parts ?? [];
    const imagePart = parts.find(
      (p: { inlineData?: { data: string; mimeType: string } }) => p.inlineData
    );

    if (!imagePart?.inlineData?.data) {
      console.error('[GoogleGemini] Unexpected response structure:', JSON.stringify(json));
      throw new Error('AI service returned an unexpected format');
    }

    return {
      imageBase64: imagePart.inlineData.data,
      mimeType: imagePart.inlineData.mimeType ?? 'image/webp',
      modelUsed: this.modelId,
    };
  }
}
