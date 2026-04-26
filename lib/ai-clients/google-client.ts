/**
 * ─── google-client.ts ────────────────────────────────────────────────────────
 *
 * Shared Google AI API client for NexTxAi.
 * All Google Generative Language API calls go through this module ONLY.
 *
 * Security Rules (non-negotiable):
 *   - GOOGLE_AI_API_KEY is sourced ONLY from process.env here.
 *   - The key is NEVER logged, returned in responses, or referenced in frontend.
 *   - This file must NEVER be imported by any frontend/client component.
 */

const GEMINI_BASE_URL =
  'https://generativelanguage.googleapis.com/v1beta/models';

// ─── Internal ID → Real Google API model string ───────────────────────────────
// ALL STRINGS VERIFIED via GET /v1beta/models against live API (April 2026)
//
// Image generation models confirmed available:
//   gemini-2.5-flash-image          → standard image gen (generateContent)
//   gemini-3-pro-image-preview      → premium image gen  (generateContent)
//   gemini-3.1-flash-image-preview  → premium fast image (generateContent)
//
const GOOGLE_MODEL_API_MAP: Record<string, string> = {
  // Standard image generation tier
  'lucid-origin':     'gemini-2.5-flash-image',
  'nano-banana-base': 'gemini-2.5-flash-image',

  // Premium image generation tier — verified model strings
  'nano-banana-pro':  'gemini-3-pro-image-preview',
  'nano-banana-2':    'gemini-3.1-flash-image-preview',

  // Text/multimodal models (NOT image generation — return text output)
  'gemini-2.5-flash':     'gemini-2.5-flash',
  'gemini-2.0-flash-exp': 'gemini-2.0-flash',
  'gemini-image':         'gemini-2.5-flash-image',
};


export type GoogleClientInput = {
  internalModelId: string;
  systemPrompt: string;           // preset.hidden_prompt — never logged
  userInstruction: string;        // built from quality + aspect ratio config
  referenceImageBase64: string;   // no data-URI prefix
  referenceImageMimeType: string;
  width: number;
  height: number;
  temperature?: number;
};

export type GoogleClientOutput = {
  imageBase64: string;
  mimeType: string;
};

export async function callGoogleAI(
  input: GoogleClientInput
): Promise<GoogleClientOutput> {
  const apiKey = process.env.GOOGLE_AI_API_KEY;
  if (!apiKey) {
    console.error('[GoogleAI] GOOGLE_AI_API_KEY is not configured');
    throw new Error('AI service configuration error');
  }

  const apiModelString = GOOGLE_MODEL_API_MAP[input.internalModelId];
  if (!apiModelString) {
    console.error(`[GoogleAI] No verified API string for model: ${input.internalModelId}`);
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
              mime_type: input.referenceImageMimeType,
              data: input.referenceImageBase64,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: input.temperature ?? 0.7,
      // REQUIRED for image output — without this Gemini returns text-only
      responseModalities: ['TEXT', 'IMAGE'],
    },
  };

  let res: Response;
  try {
    // VULN-01 FIX: API key in header, never in URL query parameter.
    // x-goog-api-key is the Google-supported header for this API.
    res = await fetch(
      `${GEMINI_BASE_URL}/${apiModelString}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey, // Never in URL — prevents log exposure
        },
        body: JSON.stringify(requestBody),
      }
    );
  } catch (err) {
    console.error('[GoogleAI] Network error:', err);
    throw new Error('AI service unreachable');
  }

  if (!res.ok) {
    const errText = await res.text();
    console.error('[GoogleAI] API error:', res.status, errText);
    throw new Error('AI service returned an error');
  }

  const json = await res.json();

  // Extract image from response — API returns camelCase: inlineData / mimeType
  const parts = json?.candidates?.[0]?.content?.parts ?? [];
  const imagePart = parts.find(
    (p: { inlineData?: { data: string; mimeType: string } }) => p.inlineData
  );

  if (!imagePart?.inlineData?.data) {
    console.error('[GoogleAI] Unexpected response structure:', JSON.stringify(json));
    throw new Error('AI service returned an unexpected format');
  }

  return {
    imageBase64: imagePart.inlineData.data,
    mimeType: imagePart.inlineData.mimeType ?? 'image/webp',
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// callGeminiFlash — Shared multimodal client (Section 6 of preset instructions)
//
// Used by: lib/services/preset-model-handler.ts
// Model:   gemini-flash-latest (text + optional vision input)
// Returns: text or image output depending on model response
//
// This is the SINGLE shared function for all preset-based Gemini requests.
// No preset logic lives here — just send / receive / validate / throw safe errors.
// ─────────────────────────────────────────────────────────────────────────────

export type GeminiFlashInput = {
  systemPrompt: string;    // from preset.prompt in DB — never returned to client
  userInput: string;       // text instruction from user
  imageBase64?: string;    // optional reference image, no data-URI prefix
  imageMimeType?: string;  // e.g. 'image/jpeg'
  temperature?: number;
};

export type GeminiFlashOutput = {
  text?: string;
  imageBase64?: string;
  mimeType?: string;
};

export async function callGeminiFlash(
  input: GeminiFlashInput
): Promise<GeminiFlashOutput> {
  const apiKey = process.env.GOOGLE_AI_API_KEY;
  if (!apiKey) {
    // Internal error — do NOT surface key name or value to caller
    console.error('[GeminiFlash] GOOGLE_AI_API_KEY is not configured');
    throw new Error('AI service configuration error');
  }

  // Build user content parts — text always present, image optional
  const userParts: Array<
    | { text: string }
    | { inline_data: { mime_type: string; data: string } }
  > = [{ text: input.userInput || ' ' }];

  if (input.imageBase64 && input.imageMimeType) {
    userParts.push({
      inline_data: {
        mime_type: input.imageMimeType,
        data: input.imageBase64,
      },
    });
  }

  const requestBody = {
    system_instruction: {
      parts: [{ text: input.systemPrompt }],
    },
    contents: [
      {
        role: 'user',
        parts: userParts,
      },
    ],
    generationConfig: {
      temperature: input.temperature ?? 0.7,
    },
  };

  let res: Response;
  try {
    // VULN-01 FIX: API key in header, never in URL query parameter.
    res = await fetch(
      `${GEMINI_BASE_URL}/gemini-flash-latest:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey, // Never in URL — prevents log exposure
        },
        body: JSON.stringify(requestBody),
      }
    );
  } catch (err) {
    console.error('[GeminiFlash] Network error:', err);
    throw new Error('AI service unreachable');
  }

  if (!res.ok) {
    // Log internal detail server-side; return only generic message to caller
    const errText = await res.text();
    console.error('[GeminiFlash] API error:', res.status, errText);
    throw new Error('AI service returned an error');
  }

  const json = await res.json();
  // API returns camelCase: inlineData / mimeType (not snake_case)
  const parts = (json?.candidates?.[0]?.content?.parts ?? []) as Array<{
    text?: string;
    inlineData?: { data: string; mimeType: string };
  }>;

  // Text response (most common for gemini-flash-latest)
  const textPart = parts.find((p) => typeof p.text === 'string');
  if (textPart?.text) {
    return { text: textPart.text };
  }

  // Image response (multimodal generation fallback)
  const imagePart = parts.find((p) => p.inlineData);
  if (imagePart?.inlineData?.data) {
    return {
      imageBase64: imagePart.inlineData.data,
      mimeType: imagePart.inlineData.mimeType ?? 'image/webp',
    };
  }

  console.error('[GeminiFlash] Unexpected response structure:', JSON.stringify(json));
  throw new Error('AI service returned an unexpected format');
}
