# Problem 2 — Agency Plan Database Constraint

## Task Description

The `user_subscriptions` table in Supabase has a PostgreSQL `CHECK` constraint that only permits four plan values:

```sql
plan = ANY (ARRAY['free', 'starter', 'pro', 'ultimate'])
```

However, the Stripe webhook handler (`app/api/stripe/webhook/route.ts`) maps `STRIPE_PRICE_AGENCY` to `plan: 'agency'`. When a user completes an Agency checkout:

1. Stripe charges the card ✅
2. Webhook fires `checkout.session.completed` ✅
3. Webhook calls `supabaseAdmin.from('user_subscriptions').update({ plan: 'agency' ... })` ❌
4. **PostgreSQL rejects the update** — CHECK violation thrown
5. Webhook handler catches the error and returns 500
6. Stripe retries the webhook 3 more times; all fail
7. User is charged $19.99/month but left on the free tier

This is a critical billing integrity bug.

## Objective

- Add `'agency'` to the `plan` CHECK constraint
- Ensure the migration is idempotent (safe to re-run)
- Verify the `user_subscriptions.status` constraint also includes all needed values
- Confirm the webhook `PLAN_MAP` and the DB constraint are fully aligned

## Constraints

- SQL must be idempotent (use `DROP CONSTRAINT IF EXISTS` + `ADD CONSTRAINT`)
- Must not lock the table for an extended period (use standard `ALTER TABLE`)
- Must not alter any other column or constraint
- RLS policies must remain intact after the migration

## Agent Role

**Builder**

## Depends On

Nothing — independent.

## Input

**Current constraint (inferred from audit):**
```sql
ALTER TABLE user_subscriptions
  ADD CONSTRAINT user_subscriptions_plan_check
  CHECK (plan = ANY (ARRAY['free', 'starter', 'pro', 'ultimate']));
```

**Webhook PLAN_MAP (app/api/stripe/webhook/route.ts lines 20–25):**
```typescript
const PLAN_MAP: Record<string, { name: string; credits: number }> = {
  [process.env.STRIPE_PRICE_STARTER  || '']: { name: 'starter',  credits: 250  },
  [process.env.STRIPE_PRICE_PRO      || '']: { name: 'pro',      credits: 550  },
  [process.env.STRIPE_PRICE_AGENCY   || '']: { name: 'agency',   credits: 1200 },
  [process.env.STRIPE_PRICE_ULTIMATE || '']: { name: 'ultimate', credits: 2600 },
};
```

**Current status constraint:**
```sql
status = ANY (ARRAY['active', 'trialing', 'past_due', 'canceled', 'incomplete'])
```

## Expected Output

A single idempotent SQL migration to run in Supabase SQL editor:

```sql
-- Migration: add_agency_plan_to_constraint
-- Safe to re-run: drops and recreates the constraint

ALTER TABLE user_subscriptions
  DROP CONSTRAINT IF EXISTS user_subscriptions_plan_check;

ALTER TABLE user_subscriptions
  ADD CONSTRAINT user_subscriptions_plan_check
  CHECK (plan = ANY (ARRAY[
    'free'::text,
    'starter'::text,
    'pro'::text,
    'agency'::text,
    'ultimate'::text
  ]));
```

Plus a verification query to confirm the constraint is active:

```sql
SELECT conname, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'user_subscriptions'::regclass
  AND conname = 'user_subscriptions_plan_check';
```

## Notes for AI

- The `::text` casts ensure the array compares correctly against the `text` column type
- After applying this migration, re-test Agency checkout in Stripe's test mode
- Also confirm in the `credit_transactions` table that no orphaned `grant` rows exist for Agency users who were charged but not provisioned
- The dashboard billing page (`billing/page.tsx`) does NOT currently render an Agency plan card — that is handled in Problem 3

## Solution

<!-- Builder Agent: Fill this section -->
