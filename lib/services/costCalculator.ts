/**
 * ─── costCalculator.ts ───────────────────────────────────────────────────────
 *
 * Implements §2 + §3 of final_plan_for_subscription_plan.md:
 *   "True-Value Compute" — pure table lookup, 1 Credit = $0.01 API cost.
 *
 * The old multiplier algorithm (presetBase × resMult × modelMult) has been
 * replaced by a flat Map lookup against MODEL_COST_TABLE.
 *
 * NOTE: The resolution and preset fields are preserved in the interface for
 * backwards-compatibility with existing callers, but they no longer affect
 * the credit cost — cost is determined exclusively by the model choice, which
 * already encodes the compute weight for any given operation (§5, directive 2).
 */

import { getModelCreditCost, MIN_CREDIT_COST } from '../constants/pricing';

export interface GenerationRequest {
  models: string[]; // e.g. ['flux-2-pro'] or ['nano-banana-pro', 'seedream-4.5']
  resolution?: string; // retained for compatibility — no longer affects cost
  preset?: string;     // retained for compatibility — no longer affects cost
}

/**
 * calculateGenerationCost
 *
 * Performs a flat table lookup to determine the total credit cost.
 *
 * Single model  → cost = MODEL_COST_TABLE[model]
 * Dual-model    → cost = costA + Math.ceil(costB * 0.8)   (secondary model discount)
 *
 * The dual-model discount is preserved from the old system — a secondary model
 * paired pass is cheaper because it operates on an already-generated canvas.
 */
export function calculateGenerationCost(req: GenerationRequest): number {
  if (!req.models || req.models.length === 0) {
    throw new Error('At least one model must be provided for cost calculation.');
  }

  const costA = getModelCreditCost(req.models[0]);

  if (req.models.length === 1) {
    return Math.max(MIN_CREDIT_COST, costA);
  }

  // Dual-Model Bundle: secondary model pass is charged at 80%
  const costB = getModelCreditCost(req.models[1]);
  return Math.max(MIN_CREDIT_COST, costA + Math.ceil(costB * 0.8));
}
