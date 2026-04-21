/**
 * ─── NexTxAi Credit Economy — True-Value Compute Table ─────────────────────
 *
 * New Rule (§2 of final_plan_for_subscription_plan.md):
 *   1 Credit  =  $0.01 of real-world API compute cost.
 *
 * This file replaces the old multiplier-based system
 * (MODEL_MULTIPLIERS × RESOLUTION_MULTIPLIERS × PRESET_BASE_COSTS).
 * Those constants are kept below as @deprecated stubs so existing imports
 * compile without error, but they should NOT be used in new code.
 */

// ─── §3 Authorized AI Model Roster ───────────────────────────────────────────
// Key  = model identifier used in GenerationRequest.models[]
// Value = exact credits to deduct (1 credit = $0.01 API cost; 50 % margin applied)
export const MODEL_COST_TABLE: Record<string, number> = {
  // Gemini / OSS baseline
  'gemini-2.5-flash':        1, // < $0.01  → minimum floor
  'standard-oss':            1, // $0.01    → 1 Credit  (SD / SDXL / Nano base)
  'gemini-2.0-flash-exp':    1, // treated as standard-oss equivalent

  // Nano Banana suite
  'nano-banana-pro':         4, // $0.04    → 4 Credits  (heavy upscale / mid-tier)
  'nano-banana-pro-2':       5, // $0.05    → 5 Credits  (advanced 4K upscale)
  'nano-banana-base':        1, // legacy alias → 1 Credit

  // Seedream
  'seedream-4.5':            5, // $0.05    → 5 Credits  (high-tier img2img + refiner)

  // Flux
  'flux-2-pro':              4, // $0.04    → 4 Credits  (elite baseline image)
  'flux-2-ultra':            6, // $0.06    → 6 Credits  (elite 4K heavy-duty raw)
  'flux-1.1-pro':            4, // alias for older flux-2-pro cost tier
  'flux-1.1-ultra':          6, // alias for flux-2-ultra cost tier

  // OpenAI / third-party elites
  'dall-e-3-hd':             8, // $0.08    → 8 Credits  (API elite standard)
  'ideogram-3.0':            9, // $0.09    → 9 Credits  (API max render quality)

  // Legacy budget pipeline
  'sdxl-upscaler':           3, // $0.03    → 3 Credits  (base gen + Magnific pass)
};

/** Minimum credit charge — no generation can cost less than 1 credit. */
export const MIN_CREDIT_COST = 1;

/**
 * Returns the flat credit cost for a given model identifier.
 * Falls back to MIN_CREDIT_COST if the model is not in the table.
 */
export function getModelCreditCost(modelId: string): number {
  return MODEL_COST_TABLE[modelId] ?? MIN_CREDIT_COST;
}

// ─── Dynamic Credit Model ─────────────────────────────────────────────────────
//
// Final cost = ceil( model_base × resolution_multiplier × aspect_multiplier )
//
// This replaces the flat-rate model. All three factors are required.
// Server-side usage:    computeCreditCost(modelId, resolution, aspectRatio)
// Frontend preview:     use RESOLUTION_CREDIT_MULTIPLIERS + ASPECT_CREDIT_MULTIPLIERS
//                       with the category base cost (CATEGORY_TO_BASE_COST on client)

/** Cost scales with the total pixel area produced at each resolution tier. */
export const RESOLUTION_CREDIT_MULTIPLIERS: Record<string, number> = {
  '1K': 1.0,   // STD  — baseline (1024×1024 equivalent)
  '2K': 1.5,   // HIGH — ~4× pixels, subsidised for UX
  '4K': 2.5,   // PRO  — ~16× pixels, premium tier
};

/**
 * Aspect ratio complexity premium.
 * Standard formats (1:1, 16:9, 4:3, 9:16, 3:2, 2:3, 3:4) = 1.0×.
 * Non-standard / social formats (21:9, 4:5) attract a 10 % premium
 * because they require specialised composition and framing by the model.
 */
export const ASPECT_CREDIT_MULTIPLIERS: Record<string, number> = {
  '1:1':  1.0,
  '16:9': 1.0,
  '9:16': 1.0,
  '4:3':  1.0,
  '3:4':  1.0,
  '3:2':  1.0,
  '2:3':  1.0,
  '21:9': 1.1,   // cinematic ultrawide — complex composition
  '4:5':  1.1,   // Instagram portrait — specialised framing
};

/**
 * Authoritative credit cost for a generation request.
 * Always use this server-side — do NOT use getModelCreditCost() for new code.
 *
 * cost = ceil( model_base × resolution_mult × aspect_mult )
 *
 * @param modelId     Internal model ID (from preset.preferred_model)
 * @param resolution  '1K' | '2K' | '4K'
 * @param aspectRatio User-selected aspect ratio string
 */
export function computeCreditCost(
  modelId:     string,
  resolution:  string,
  aspectRatio: string
): number {
  const base       = MODEL_COST_TABLE[modelId] ?? MIN_CREDIT_COST;
  const resMult    = RESOLUTION_CREDIT_MULTIPLIERS[resolution]  ?? 1.0;
  const aspectMult = ASPECT_CREDIT_MULTIPLIERS[aspectRatio]     ?? 1.0;
  return Math.max(MIN_CREDIT_COST, Math.ceil(base * resMult * aspectMult));
}

// ─── @deprecated — Old multiplier constants ───────────────────────────────────
// Kept ONLY so that files importing them still compile.
// DO NOT use these in new logic — they have been superseded by MODEL_COST_TABLE.

/** @deprecated Use MODEL_COST_TABLE via getModelCreditCost() instead. */
export const MODEL_MULTIPLIERS: Record<string, number> = {
  'lucid-origin':      1.0,
  'nano-banana-base':  1.0,
  'ideogram-3.0':      1.5,
  'seedream-4.5':      2.0,
  'flux-2-pro':        3.0,
  'nano-banana-2':     3.5,
};

/** @deprecated Use MODEL_COST_TABLE via getModelCreditCost() instead. */
export const RESOLUTION_MULTIPLIERS: Record<string, number> = {
  '1K': 1.0,
  '2K': 2.5,
  '4K': 5.0,
};

/** @deprecated Use MODEL_COST_TABLE via getModelCreditCost() instead. */
export const PRESET_BASE_COSTS: Record<string, number> = {
  Standard:  1,
  Enhanced:  2,
  Advanced:  3,
  Premium:   5,
};

// ─── Security: Models blocked for free users ──────────────────────────────────
// Free users may not access any model with a cost >= 4 credits.
// Any model added here will be rejected at the generate API gate.
export const FREE_TIER_BLOCKED_MODELS = new Set([
  'flux-2-pro',
  'flux-1.1-pro',
  'flux-2-ultra',
  'flux-1.1-ultra',
  'nano-banana-2',
  'nano-banana-pro',
  'gemini-image',
  'dall-e-3-hd',
  'ideogram-3.0',
  'seedream-4.5',
  'nano-banana-pro-2',
]);

// ─── Security: Models blocked at 4K resolution ───────────────────────────────
// Premium models are capped at 2K max.
// Any model AND 4K combination listed here will be rejected at the generate API gate.
export const BLOCKED_AT_4K_MODELS = new Set([
  'flux-2-pro',
  'flux-1.1-pro',
  'nano-banana-2',
  'nano-banana-pro',
  'gemini-image',
  'seedream-4.5',
  'nano-banana-pro-2',
]);

// ─── Routing: Google-routed model identifiers ─────────────────────────────────
// Internal model IDs that must be dispatched through the Google AI client.
// model-router.ts checks this Set to select the correct provider.
export const GOOGLE_MODEL_IDS = new Set([
  'lucid-origin',
  'nano-banana-base',
  'nano-banana-2',
  'nano-banana-pro',
  'gemini-2.5-flash',
  'gemini-2.0-flash-exp',
  'gemini-image',
]);
