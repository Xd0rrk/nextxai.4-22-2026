# Problem 3 — Billing Page Stale Credit Numbers + Missing Agency Plan

## Task Description

The billing dashboard (`app/dashboard/billing/page.tsx`) has two compounding issues:

**Issue A — Stale credit numbers:**
The `PLANS` array hardcodes credit amounts that no longer match the authoritative values in the Stripe webhook handler:

| Plan     | Billing Page | Webhook (Truth) |
|----------|:------------:|:---------------:|
| Starter  | 80 credits   | **250 credits** |
| Pro      | 300 credits  | **550 credits** |
| Ultimate | 700 credits  | **2600 credits**|

Users comparing what they see on the billing page vs. what they actually receive will rightfully feel misled.

**Issue B — Agency plan missing:**
The billing page `PLANS` array has only 3 items (`Starter`, `Pro`, `Ultimate`). The `Agency` plan ($19.99/mo, 1200 credits) is not shown, so Agency subscribers cannot see their plan as "Active", and new users cannot upgrade to Agency from within the dashboard.

## Objective

- Sync `PLANS` array credit values with the webhook's `PLAN_MAP` (250/550/1200/2600)
- Add the Agency plan card to the `PLANS` array in the correct position (between Pro and Ultimate)
- Ensure the Agency plan card renders correctly when `currentPlan === 'agency'`
- Ensure the Stripe price ID for Agency is correctly wired to the checkout flow

## Constraints

- Change only `app/dashboard/billing/page.tsx`
- Do not alter Stripe price IDs — reference `process.env.NEXT_PUBLIC_STRIPE_PRICE_AGENCY`
- Agency card must follow the same UI pattern as other plan cards
- The `isCurrent` detection must work for `planKey: 'agency'`

## Agent Role

**Builder**

## Depends On

- **Problem 2 must be resolved first** — the Agency plan must be insertable to the DB before the billing UI can activate it

## Input

Current `PLANS` array in `app/dashboard/billing/page.tsx` (lines 13–63):

```typescript
const PLANS = [
  {
    name: 'Starter',
    planKey: 'starter',
    price: '$2.99',      // ← wrong price (should be $4.99 per pricing-card.tsx)
    credits: 80,         // ← should be 250
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER || 'price_starter',
    ...
  },
  {
    name: 'Pro',
    planKey: 'pro',
    price: '$9.99',
    credits: 300,        // ← should be 550
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO || 'price_pro',
    popular: true,
    ...
  },
  {
    name: 'Ultimate',
    planKey: 'ultimate',
    price: '$14.99',     // ← should be $39.99
    credits: 700,        // ← should be 2600
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_ULTIMATE || 'price_ultimate',
    ...
  },
];
```

**Source of truth (webhook PLAN_MAP):**
- Starter  → 250 credits / $4.99
- Pro      → 550 credits / $9.99
- Agency   → 1200 credits / $19.99
- Ultimate → 2600 credits / $39.99

## Expected Output

A complete replacement `PLANS` array with corrected values and the Agency plan inserted:

```typescript
const PLANS = [
  {
    name: 'Starter',
    planKey: 'starter',
    price: '$4.99',
    interval: 'month',
    credits: 250,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER || 'price_starter',
    description: 'Perfect for exploring and casual use.',
    features: [
      '250 Credits/month',
      'All presets unlocked',
      'Standard & HD resolution',
      'No watermark',
      'Dynamic credit scaling',
    ],
  },
  {
    name: 'Pro',
    planKey: 'pro',
    price: '$9.99',
    interval: 'month',
    credits: 550,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO || 'price_pro',
    description: 'For professionals needing consistent daily volume.',
    features: [
      '550 Credits/month',
      'All presets unlocked',
      'HD & 4K Ultra resolution',
      'No watermark',
      'Priority processing queue',
    ],
    popular: true,
  },
  {
    name: 'Agency',
    planKey: 'agency',
    price: '$19.99',
    interval: 'month',
    credits: 1200,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_AGENCY || 'price_agency',
    description: 'High-volume credits for teams and professional studios.',
    features: [
      '1,200 Credits/month',
      'All resolutions incl. 4K Ultra',
      'All premium models',
      'Priority 24/7 support',
      'Early access features',
    ],
  },
  {
    name: 'Ultimate',
    planKey: 'ultimate',
    price: '$39.99',
    interval: 'month',
    credits: 2600,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_ULTIMATE || 'price_ultimate',
    description: 'Maximum output for power users and agencies.',
    features: [
      '2,600 Credits/month',
      'All resolutions incl. 4K Ultra',
      'All models incl. Ideogram 3.0',
      'No watermark',
      'Ultra-priority processing',
    ],
  },
];
```

## Notes for AI

- The `NEXT_PUBLIC_STRIPE_PRICE_AGENCY` env var is already defined in `.env.local` (line 39)
- The checkout flow reads `priceId` from the plan card and POSTs to `/api/stripe/checkout` — no other changes needed
- The `isCurrent` check uses `currentPlan === plan.planKey` — `'agency'` will match correctly once Problem 2 is resolved
- Remove the now-incorrect `$2.99` price for Starter (it was always $4.99)

## Solution

<!-- Builder Agent: Fill this section -->
