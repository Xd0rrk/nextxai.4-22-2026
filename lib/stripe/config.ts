/**
 * Stripe to Credit Mapping — §4 of final_plan_for_subscription_plan.md
 *
 * Updated to reflect the True-Value Compute economy (1 Credit = $0.01 API cost).
 * All credit values here must stay in sync with PLAN_MAP in the webhook route.
 */

export const STRIPE_CREDIT_MAP: Record<string, number> = {
  // ── Subscription Tiers ───────────────────────────────────────────────────
  [process.env.STRIPE_PRICE_STARTER  || '']: 250,   // $4.99/mo
  [process.env.STRIPE_PRICE_PRO      || '']: 550,   // $9.99/mo  — includes Volume Bonus
  [process.env.STRIPE_PRICE_AGENCY   || '']: 1200,  // $19.99/mo — includes Heavy Bonus
  [process.env.STRIPE_PRICE_ULTIMATE || '']: 2600,  // $39.99/mo
  [process.env.STRIPE_PRICE_STARTER_ANNUAL  || '']: 3000,   // $47.90/yr
  [process.env.STRIPE_PRICE_PRO_ANNUAL      || '']: 6600,   // $95.90/yr
  [process.env.STRIPE_PRICE_AGENCY_ANNUAL   || '']: 14400,  // $191.90/yr
  [process.env.STRIPE_PRICE_ULTIMATE_ANNUAL || '']: 31200,  // $383.90/yr

  // ── One-time Add-on Packs ────────────────────────────────────────────────
  [process.env.STRIPE_PRICE_ADDON_100 || '']: 100,  // small add-on
  [process.env.STRIPE_PRICE_ADDON_250 || '']: 250,  // medium add-on
  [process.env.STRIPE_PRICE_ADDON_500 || '']: 500,  // large add-on
};

/** Free tier: 2 credits consumed per day (daily cap enforced by the generate API) */
export const FREE_DAILY_CREDITS = 2;

/** Free tier: monthly credit allocation (60 credits total, capped at 2/day) */
export const FREE_MONTHLY_CREDITS = 60;
