# NexTxAi Integration TaskBar

> Last Updated: 2026-04-04 | Status: ✅ ALL PHASES COMPLETE | Build: ✅ PASSING

---

## Phase 1: Database Schema — Align `generations` Table with Plan §8

| # | Task | Status |
|---|------|--------|
| 1.1 | Add `credits_used` column to `generations` table | ✅ Completed |
| 1.2 | Verify all §8 required fields exist (`model_name`, `model_version`, `resolution`, `quality_level`, `processing_time_ms`, `r2_generated_path`) | ✅ Already Present |
| 1.3 | Remove `original_image_url` / `r2_original_path` columns (violates §4 transient policy) | ✅ Completed |
| 1.4 | Fix RLS: Enable RLS on `global_usage` and `models` tables | ✅ Completed |
| 1.5 | Fix DB functions: Add `SET search_path = ''` to all public functions | ✅ Completed |
| 1.6 | Update `user_subscriptions` plan CHECK constraint to match §9.2 (starter/pro/ultimate) | ✅ Completed |
| 1.7 | Rename `generation_count` → `credits_used`, `generation_limit` → `credits_limit` | ✅ Completed |
| 1.8 | Fix RLS policies — scope INSERT/UPDATE to `auth.uid()` | ✅ Completed |

---

## Phase 2: Backend API — Generation Pipeline (Plan §4 & §5)

| # | Task | Status |
|---|------|--------|
| 2.1 | Create `/api/generate/route.ts` — Core generation pipeline endpoint | ✅ Completed |
| 2.2 | Credit cost validation (Plan §9.1 formula: base × resolution × model) | ✅ Completed |
| 2.3 | R2 global limits enforcement (Plan §5: 10GB, 999,999 req, 20MB) | ✅ Completed |
| 2.4 | Supabase `generations` record creation with `status = 'pending'` | ✅ Completed |
| 2.5 | Gemini AI integration for image editing/generation | ✅ Completed |
| 2.6 | R2 upload of output at `/dev/{user_id}/generated/{generation_id}.webp` | ✅ Completed |
| 2.7 | Supabase record update on completion (status, R2 URL, processing time, credits_used) | ✅ Completed |
| 2.8 | Retry logic (max 3 attempts, revert to pending, idempotency) per Plan §14 | ✅ Completed |
| 2.9 | Create `/api/generate/status/[id]/route.ts` — Status polling endpoint | ✅ Completed |
| 2.10 | Model routing per §10.1 (standard→basic model, advanced/premium→pro model) | ✅ Completed |
| 2.11 | Soft throttle detection (>10 jobs/hour flags low priority) | ✅ Completed |
| 2.12 | Create `/api/gallery/route.ts` — gallery data fetch endpoint | ✅ Completed |
| 2.13 | Create `/api/gallery/[id]/route.ts` — gallery delete endpoint (with R2 cleanup) | ✅ Completed |

---

## Phase 3: Backend API — Credit & Subscription System (Plan §9 & §10)

| # | Task | Status |
|---|------|--------|
| 3.1 | Fix `/api/user/subscription/route.ts` — query by `user_id` via profile lookup | ✅ Completed |
| 3.2 | Fix `/api/stripe/checkout/route.ts` — remove `email` column ref from `user_subscriptions` | ✅ Completed |
| 3.3 | Fix `/api/stripe/portal/route.ts` — query by `user_id` via profile lookup | ✅ Completed |
| 3.4 | Stripe webhook: proper plan mapping (starter→80cr, pro→300cr, ultimate→700cr) | ✅ Completed |
| 3.5 | Stripe webhook: credit reset on renewal (`invoice.payment_succeeded`) | ✅ Completed |
| 3.6 | Stripe webhook: subscription deletion → revert to `free` plan | ✅ Completed |
| 3.7 | Create `/api/credits/addons/route.ts` — Credit top-up (100/$4.99, 250/$9.99, 500/$18.99) | ✅ Completed |

---

## Phase 4: Frontend — Generation UI (Plan §11)

| # | Task | Status |
|---|------|--------|
| 4.1 | Build `/dashboard/generate` page — preset selector, image upload, quality selector | ✅ Completed |
| 4.2 | Live credit cost display (preset × resolution multiplier per §9.1) | ✅ Completed |
| 4.3 | Resolution selector toggle (Standard/High/Ultra, locked for free users) | ✅ Completed |
| 4.4 | Premium messaging: "This will use more credits due to higher quality" | ✅ Completed |
| 4.5 | Generation status polling UI (non-blocking, 2s interval, resilient per §14) | ✅ Completed |
| 4.6 | Update gallery page to load real data from Supabase `generations` table | ✅ Completed |
| 4.7 | Updated Sidebar: Generate nav link + real credit count from `useUserData` | ✅ Completed |
| 4.8 | Updated dashboard overview: credits now use `credits_limit - credits_used` | ✅ Completed |

---

## Phase 5: Frontend — Billing UI Update (Plan §9.2)

| # | Task | Status |
|---|------|--------|
| 5.1 | Update billing plans to §9.2 (Starter $2.99/80cr, Pro $9.99/300cr, Ultimate $14.99/700cr) | ✅ Completed |
| 5.2 | Add credit add-on purchase options (100/$4.99, 250/$9.99, 500/$18.99) — paid users only | ✅ Completed |
| 5.3 | Display credits remaining (color-coded progress bar, reset date) | ✅ Completed |
| 5.4 | Suspense boundary for `useSearchParams` (Next.js 15 compliance) | ✅ Completed |

---

## Phase 6: Security & Hardening (Plan §6 & §13)

| # | Task | Status |
|---|------|--------|
| 6.1 | Zero direct R2 access from frontend — all through `/api/generate` and `/api/gallery` | ✅ Verified |
| 6.2 | Soft throttle: >10 jobs/hour detected (§10.2) | ✅ Completed |
| 6.3 | Hard enforcement: block generation if credits_remaining < credit_cost | ✅ Completed |
| 6.4 | RLS policies fixed — INSERT/UPDATE scoped to `auth.uid()` not open `true` | ✅ Completed |
| 6.5 | DB functions secured with `SET search_path = '' SECURITY DEFINER` | ✅ Completed |
| 6.6 | `global_usage` → service_role only, `models` → public read | ✅ Completed |

---

## ⚠️ Action Required (Config — Cannot be automated)

| Item | What To Do |
|------|------------|
| Stripe Price IDs | Create products/prices in Stripe dashboard and set `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_ULTIMATE`, `STRIPE_PRICE_ADDON_*` in `.env.local` |
| Google OAuth | Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env.local` for production auth |
| Stripe Webhook | Register `https://yourdomain.com/api/stripe/webhook` in Stripe dashboard → Webhooks |

---

## Summary

| Phase | Total Tasks | Completed |
|-------|-------------|-----------|
| Phase 1 — Database | 8 | 8 ✅ |
| Phase 2 — Generation API | 13 | 13 ✅ |
| Phase 3 — Credit/Stripe API | 7 | 7 ✅ |
| Phase 4 — Generation UI | 8 | 8 ✅ |
| Phase 5 — Billing UI | 4 | 4 ✅ |
| Phase 6 — Security | 6 | 6 ✅ |
| **TOTAL** | **46** | **46** ✅ |

**Build Status**: ✅ `next build` passes — Exit code 0
