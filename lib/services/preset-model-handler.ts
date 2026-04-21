/**
 * ─── preset-model-handler.ts ─────────────────────────────────────────────────
 *
 * Single service handler for all preset-based AI generation requests.
 *
 * Architecture (Section 3):
 *   - ONE shared Gemini client used for ALL presets (callGeminiFlash)
 *   - No per-preset API files
 *   - No duplicated fetch logic
 *   - Stateless execution; no cross-preset memory or state (Section 7)
 *
 * Security (Section 5):
 *   - API key never appears here — handled entirely in google-client.ts
 *   - Provider name, model name, internal routing: NEVER returned to caller
 *   - All error messages sanitized before returning
 *   - Internal errors logged server-side only
 *
 * This file MUST NOT be imported by any frontend/client component.
 */

import { supabaseAdmin } from '@/lib/supabase-admin';
import { callGeminiFlash, GeminiFlashOutput } from '@/lib/ai-clients/google-client';

// ─── Types ────────────────────────────────────────────────────────────────────

export type PresetModelRequest = {
  presetId: string;
  userInput: string;
  referenceImage?: string; // base64 string (with or without data-URI prefix)
};

/**
 * Output returned to the caller (route handler).
 * CALLER IS RESPONSIBLE for not forwarding presetName to the client.
 * text / imageBase64 are safe to return; mimeType is safe.
 */
export type PresetModelOutput = {
  text?: string;
  imageBase64?: string;
  mimeType?: string;
};

// ─── Internal preset shape from DB ───────────────────────────────────────────

type PresetRow = {
  id: string;
  name: string;
  prompt: string | null;
  is_active: boolean;
};

// ─── Max payload size guard ───────────────────────────────────────────────────
// base64 at 10MB raw ≈ 13.7MB encoded
const MAX_IMAGE_BASE64_LENGTH = 14_000_000;

// ─────────────────────────────────────────────────────────────────────────────
// STEP 1 — Architecture analysis performed:
//   - Preset configs loaded from 'presets' table via supabaseAdmin
//   - system prompt stored in preset.prompt column (server-side only)
//   - AI execution via callGeminiFlash in lib/ai-clients/google-client.ts
//   - This function is called per-request; no persistent state
// ─────────────────────────────────────────────────────────────────────────────

export async function handlePresetModelRequest(
  req: PresetModelRequest
): Promise<PresetModelOutput> {

  // ── STEP 2: Load preset config from database ────────────────────────────────
  // Only load fields needed here; hidden_prompt stays server-side always.
  const { data: preset, error: presetError } = await supabaseAdmin
    .from('presets')
    .select('id, name, prompt, is_active')
    .eq('id', req.presetId)
    .eq('is_active', true)
    .single<PresetRow>();

  if (presetError || !preset) {
    // Log specific reason server-side; return generic error to caller
    console.error('[PresetHandler] Preset load failed:', presetError?.message, '| id:', req.presetId);
    throw new Error('preset_not_found');
  }

  // ── STEP 3: Validate inputs ──────────────────────────────────────────────────
  const userInput = (req.userInput ?? '').trim();

  // At least one of: text or image must be provided
  if (!userInput && !req.referenceImage) {
    throw new Error('validation_error');
  }

  let cleanImageBase64: string | undefined;
  let imageMimeType: string | undefined;

  if (req.referenceImage) {
    // Extract MIME type from data-URI if present
    const mimeMatch = req.referenceImage.match(/^data:(image\/[a-zA-Z+]+);base64,/);
    imageMimeType  = mimeMatch?.[1] ?? 'image/jpeg';
    cleanImageBase64 = req.referenceImage.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');

    // Size guard
    if (cleanImageBase64.length > MAX_IMAGE_BASE64_LENGTH) {
      throw new Error('validation_error');
    }

    // Basic format check — base64 chars only
    if (!/^[A-Za-z0-9+/=]+$/.test(cleanImageBase64.slice(0, 128))) {
      throw new Error('validation_error');
    }
  }

  // ── STEP 4: Build prompt payload ─────────────────────────────────────────────
  // systemPrompt = preset.prompt from DB (NEVER exposed to frontend)
  // Each preset brings its own system prompt → different outputs, same API (Section 7)
  const systemPrompt =
    preset.prompt?.trim() ||
    `You are a professional AI assistant operating in "${preset.name}" mode.`;

  // ── STEP 5: Call shared Gemini Flash client ───────────────────────────────────
  // ONE shared function handles ALL presets (Section 3.1 & 6)
  // No model name, provider, or key handled here — all in google-client.ts
  let aiResult: GeminiFlashOutput;
  try {
    aiResult = await callGeminiFlash({
      systemPrompt,
      userInput,
      imageBase64: cleanImageBase64,
      imageMimeType,
    });
  } catch (err) {
    // Log internal error; return sanitized message only (Section 5)
    console.error('[PresetHandler] callGeminiFlash failed:', err instanceof Error ? err.message : err);
    throw new Error('generation_failed');
  }

  // ── STEP 6: Validate response ─────────────────────────────────────────────────
  if (!aiResult.text && !aiResult.imageBase64) {
    console.error('[PresetHandler] AI returned empty response for preset:', preset.id);
    throw new Error('generation_failed');
  }

  // ── STEP 7: Return formatted output ──────────────────────────────────────────
  // Return ONLY safe fields — no provider, no model name, no routing info (Section 5)
  return {
    text:        aiResult.text,
    imageBase64: aiResult.imageBase64,
    mimeType:    aiResult.mimeType,
  };
}
