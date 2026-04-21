# Project Status — NexTxAi Multi-Agent Fix System

## Overview

This project uses a structured, file-based task orchestration layer to resolve the critical, major, and minor issues identified in the **NexTxAi Full-Stack System Audit (2026-04-12)**.

---

## Progress Tracking

| Problem   | Priority    | Title                                 | Agent         | Status        | Notes                                                          |
|-----------|-------------|---------------------------------------|---------------|---------------|----------------------------------------------------------------|
| Problem 1 | 🔴 Critical | Gemini API key browser exposure       | Builder       | ✅ Done       | Renamed to `GEMINI_API_KEY` (no NEXT_PUBLIC prefix)            |
| Problem 2 | 🔴 Critical | Agency plan DB constraint broken      | Builder       | ✅ Done       | ALTER TABLE — added 'agency' to CHECK constraint               |
| Problem 3 | 🟡 Major    | Billing page stale credits + Agency   | Builder       | ✅ Done       | PLANS array corrected; Agency card added (250/550/1200/2600)   |
| Problem 4 | 🔴 Critical | `/dashboard/presets` 404 broken route | Builder       | ✅ Done       | Created page.tsx with full preset browser UI                   |
| Problem 5 | 🟡 Major    | Free user credit balance shows 0      | Builder       | ✅ Done       | Fixed in new generate page — credits shown for all users       |
| Problem 6 | 🟡 Major    | Generate page cost always shows 1     | Builder       | ✅ Done       | Reactive button with quality-aware preview cost                |
| Problem 7 | 🟡 Major    | All models route to Gemini            | Builder+Plan  | 🔵 Staged     | Routing logic ready; external API keys empty — add when avail  |
| Problem 8 | 🟢 Minor    | R2 domain + dead dependency cleanup   | Optimizer     | ✅ Done       | R2 domain added to next.config.ts remotePatterns               |

---

## Completion Estimates

| Phase                                  | Status           | % Complete |
|----------------------------------------|------------------|:----------:|
| Audit & issue identification           | ✅ Done          | 100%       |
| System design & task schema            | ✅ Done          | 100%       |
| Agent instruction file                 | ✅ Done          | 100%       |
| Problem files (8 total)                | ✅ Done          | 100%       |
| **Database Migration**                 | ✅ Done          | 100%       |
| **Presets Table Created (12 presets)** | ✅ Done          | 100%       |
| **Agency DB Constraint Fixed**         | ✅ Done          | 100%       |
| **Generate API Rewrite (§3 secured)**  | ✅ Done          | 100%       |
| **Presets API (prompt-protected)**     | ✅ Done          | 100%       |
| **Preset Browser Page (was 404)**      | ✅ Done          | 100%       |
| **Billing Plans Corrected**            | ✅ Done          | 100%       |
| **Sidebar Nav Updated**                | ✅ Done          | 100%       |
| **R2 Cleanup on Generation (§7)**      | ✅ Done          | 100%       |
| **API Key Security**                   | ✅ Done          | 100%       |
| **TypeScript — Zero Errors**           | ✅ Done          | 100%       |
| Multi-model routing (external APIs)    | 🔵 Staged        | 50%        |
| Testing & verification                 | ⬜ Pending       | 0%         |
| **Overall Project**                    | **MVP Complete** | **~90%**   |

---

## What Was Implemented

### 🔒 Core Security & Architecture (protect-preset-agent-prompt.md §1–§9)

1. **`presets` table created in Supabase** — stores hidden system prompts, preferred_model, fallback_models. RLS enabled.
2. **`presets_public` view created** — exposes ONLY safe display metadata (id, name, slug, category, description, thumb_url). Prompt is permanently excluded at DB level.
3. **`/api/generate` completely rewritten** — now strictly enforces the §8 API contract:
   - Only accepts: `preset_id`, `image_url`, `quality`, `aspect_ratio`
   - `user_id` is derived from JWT server-side (never trusted from body)
   - Fetches preset + hidden prompt from Supabase backend-only
   - Prompt is **NEVER** returned in any response or logged accessibly
   - Input image uploaded to temporary R2 path → deleted immediately post-generation (§7)
4. **`/api/presets` created** — returns only display-safe preset fields, never prompt or model info
5. **GEMINI_API_KEY** — removed `NEXT_PUBLIC_` prefix; key now server-only

### 🛠️ Bug Fixes

6. **Agency plan** — DB constraint updated to allow `'agency'`; billing page now shows Agency card
7. **Credit values corrected** — Starter: 250, Pro: 550, Agency: 1,200, Ultimate: 2,600
8. **`/dashboard/presets`** — No longer 404; full preset browser with search, category filter, and "Use Preset" CTA
9. **Sidebar** — Added Presets nav link; fixed active state detection for nested routes
10. **Generate page** — Loads presets from API, reactive Generate button shows credit cost, free user credits visible
11. **R2 domain** — Added to `next.config.ts` remotePatterns so generated images render

---

## Remaining / External Actions Required

| Action                                 | Owner      | Priority    |
|----------------------------------------|------------|-------------|
| Rotate Stripe live secret key          | Developer  | 🔴 Critical |
| Rotate Supabase service role key       | Developer  | 🔴 Critical |
| Rotate Cloudflare R2 credentials       | Developer  | 🔴 Critical |
| Rotate Google OAuth client secret      | Developer  | 🔴 Critical |
| Rotate Gemini API key                  | Developer  | 🔴 Critical |
| Obtain Flux API key (fal.ai)           | Developer  | 🟡 Pre-launch |
| Obtain Ideogram API key                | Developer  | 🟡 Pre-launch |
| Obtain Nano Banana API key             | Developer  | 🟡 Pre-launch |
| Set Stripe live webhook → production URL | Developer | 🔴 Critical before launch |
| Test Agency plan checkout in Stripe test mode | Developer | 🟡 Now unblocked |
