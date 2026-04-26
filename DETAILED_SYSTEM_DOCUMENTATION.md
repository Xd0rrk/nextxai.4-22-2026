# NexTxAi — Complete Detailed System Documentation

---

## 1. Website Overview

**NexTxAi** is an AI-powered image generation platform built for professional and commercial use. Its core purpose is to allow users to transform reference images into high-quality, stylized outputs using a curated library of AI presets.

The platform solves a specific problem: accessing high-end AI image generation models is complex and expensive. NexTxAi simplifies this by wrapping multiple AI models behind a clean, preset-driven interface. Users do not need to write prompts or understand AI parameters. They choose a visual style (a preset), upload a reference image, select a quality level, and the system handles everything else.

The product is a web application built with Next.js. It is designed for individual creators, agencies, and businesses who need consistent, high-quality AI image outputs at scale.

**Core value propositions:**
- No prompt engineering required — presets handle all AI instructions internally
- Access to multiple top-tier AI models from a single interface
- A transparent credit system that ties directly to real compute cost
- Secure, fast output delivery via a global CDN

---

## 2. User Flow (System Behavior)

The user journey follows a clear, linear sequence from landing on the site to receiving a generated image.

### Step 1 — Landing and Authentication
The user arrives at the homepage, which explains the product and its pricing tiers. If the user does not have an account, they sign up via email and password through Supabase Auth. Returning users log in and are redirected to the dashboard.

### Step 2 — Dashboard and Navigation
After login, the user enters the dashboard. The main navigation areas are:
- **Presets** — Browse and select an AI style
- **Gallery** — View previously generated images
- **Billing** — Manage subscription and credits
- **Settings** — Manage account details

### Step 3 — Choosing a Preset
The user navigates to the Presets tab and browses the preset library. Each preset has a name, thumbnail, and category. Presets represent specific visual styles (e.g. product photography, editorial, cinematic). The user clicks a preset to enter the generation workspace for that style.

### Step 4 — Configuring the Generation
Inside the generation workspace (located at `/dashboard/presets/[presetId]`), the user configures three things:
1. **Reference image** — Uploads a photo as the source input
2. **Aspect ratio** — Selects the desired output shape (e.g. 1:1, 16:9, 9:16)
3. **Quality level** — Selects Standard, HD, or Ultra (4K)

The UI displays the credit cost of the current selection in real time before the user generates.

### Step 5 — Generating
The user clicks the Generate button. The frontend sends the request to the backend API. The system validates the request, deducts credits, calls the AI model, and stores the output.

### Step 6 — Receiving the Result
Once generation is complete, the output image is displayed directly in the workspace. The image is stored permanently on Cloudflare R2 and accessible via a public CDN URL. The user can view all past generations in the Gallery tab.

---

## 3. AI Model System

### Available Models
The platform integrates multiple AI models, each accessed via external API endpoints. The active model roster is:

| Model Name | Purpose |
|---|---|
| Gemini 2.5 Flash | Fast, efficient base-level generation |
| Standard OSS (Nano Banana Base) | Solid baseline image generation |
| Nano Banana Pro | Mid-tier upscaling and enhancement |
| Nano Banana Pro 2 | Advanced 4K upscaling |
| Seedream 4.5 | High-tier stylized generation |
| Flux 2 Pro | Elite professional baseline imagery |
| Flux 2 Ultra | Elite heavy-duty 4K raw output |
| DALL-E 3 HD | Premium image quality via OpenAI |
| Ideogram 3.0 | Maximum render quality |
| SDXL Upscaler | Post-generation upscaling |

### How Model Selection Works
Users never select a model directly. Instead, each preset has an assigned `preferred_model` and a list of `fallback_models`. When a user selects a preset and generates, the backend reads the preset record from the database and routes the job to the correct model automatically. This keeps the interface simple and ensures the best model is always used for each style.

If the primary model fails, the system can fall back to an alternative model defined in the preset's fallback list.

---

## 4. Image Generation and Resolution Logic

### How Resolution is Determined
Resolution is calculated automatically from two user inputs: the selected **aspect ratio** and the selected **quality level**. The system maps these two values to a specific pixel dimension for every generation.

The logic works as follows:
Each aspect ratio has a base width and height at Standard quality. When the user selects a higher quality level, the base dimensions are scaled up by a multiplier.

**Quality multipliers:**
- Standard (1K) — 1× base dimensions
- HD / High (2K) — 1.5× base dimensions
- Ultra (4K) — 2× base dimensions

**Base dimensions by aspect ratio (Standard quality):**

| Aspect Ratio | Width | Height |
|---|---|---|
| 1:1 | 1024 | 1024 |
| 16:9 | 1344 | 768 |
| 4:3 | 1152 | 864 |
| 4:5 | 896 | 1120 |
| 2:3 | 832 | 1248 |
| 9:16 | 768 | 1344 |
| 21:9 | 1536 | 640 |

**Example:** A user selects 16:9 aspect ratio at Ultra quality. The base size is 1344×768. Multiplied by 2 (Ultra), the output is 2688×1536.

### Resolution Restrictions
- Free users are locked to Standard quality only
- Ultra (4K) quality is only available to paid subscribers
- Premium models (those with high API cost) may have 4K disabled to protect the credit economy

---

## 5. Credit System

### What Credits Are
Credits are the internal currency of NexTxAi. Every image generation consumes a specific number of credits based on the AI model involved and the quality level selected. Credits are a unit that maps directly to real API compute cost: **1 credit = $0.01 of AI API cost**.

### How Users Get Credits
1. **Subscription** — Monthly plans include a fixed credit allocation deposited on each billing cycle. Credits do not roll over to the next month; they reset on renewal.
2. **Add-on Purchases** — Users can buy additional credit packs at any time as one-time purchases via Stripe.

Free users receive a limited daily allowance (2 generations per day) without a traditional credit balance.

### How Credits Are Used
When a user initiates a generation, the backend calculates the exact credit cost before starting. The credits are deducted from the user's balance atomically (immediately and securely) before the AI model is called. This prevents the system from running a generation and failing to collect payment.
If the generation fails due to an AI or storage error, the credits are automatically refunded to the user's balance.

### How Usage Is Tracked
All credit usage is tracked in the Supabase `user_subscriptions` table, which stores:
- `credits_limit` — total credits available in the current cycle
- `credits_used` — total credits consumed so far
A full log of every credit movement (deductions and grants) is also recorded through the `deduct_credits` and `grant_credits` database functions, providing an audit trail.

---

## 6. Credit Cost System

### Credit Cost by Model
| Model | Credit Cost |
|---|---|
| Gemini 2.5 Flash | 1 credit |
| Standard OSS / Nano Banana Base | 1 credit |
| Nano Banana Pro | 4 credits |
| Nano Banana Pro 2 | 5 credits |
| Seedream 4.5 | 5 credits |
| Flux 2 Pro | 4 credits |
| Flux 2 Ultra | 6 credits |
| DALL-E 3 HD | 8 credits |
| Ideogram 3.0 | 9 credits |

### Free Tier Special Handling
Free users do not consume credits in the traditional sense. Instead, they are allowed a maximum of 2 generations per day. They are also blocked from accessing models that cost 4 or more credits, and from using Ultra quality. These restrictions protect the platform from absorbing the cost of premium compute at no charge.

---

## 7. Presets System

### What Presets Are
Presets are curated visual styles stored in the Supabase database. Each preset is a complete package of generation instructions that the user never sees directly. When a user selects a preset, they are selecting a specific visual output style, not writing instructions themselves.

### What Each Preset Contains (Internal)
Every preset record in the database stores:
- A display name and slug (for the URL)
- A category label
- A hidden prompt — the AI instruction that drives the visual style
- A preferred model — the AI model best suited for that style
- A list of fallback models — alternatives if the primary fails
- An `is_active` flag — whether the preset is currently available

### Why This Design Exists
Hiding prompts inside presets serves two purposes: it protects the intellectual property of curated styles, and it keeps the interface simple for non-technical users. Users benefit from professional-grade prompt engineering without needing to learn it.

---

## 8. Backend Architecture

### Request Flow Overview
The backend is a Next.js API route (`/api/generate`) that serves as the single entry point for all generation requests. The flow is sequential and strictly ordered.

### Step-by-Step Request Handling
**1. Authentication:** Verifying the user's identity using a JWT token from the request.
**2. Input Parsing:** The API accepts a strict set of fields: `preset_id`, `image_url` (the base64 reference image), `quality`, and `aspect_ratio`.
**3. Preset Resolution:** The backend fetches the matching preset record from Supabase using the `preset_id`.
**4. Credit Validation:** The backend checks the user's subscription status and available credit balance.
**5. Global Limit Checks:** Two global platform limits are checked: total storage used and total API requests.
**6. Generation Record Creation:** A generation record is created in Supabase with a `pending` status.
**7. Credit Deduction:** Credits are deducted from the user's balance using a database-level atomic function.
**8. Input Image Upload (Temporary):** The reference image is temporarily uploaded to Cloudflare R2 under a private path.
**9. AI Execution:** The backend calls the AI model API with the hidden prompt from the preset and the user's configuration parameters.
**10. Output Storage:** The generated image is uploaded to a permanent path in Cloudflare R2. The temporary input image is immediately deleted.
**11. Record Finalization:** The generation record in Supabase is updated with `status = completed`.
**12. Response:** The API returns a minimal response to the client.

---

## 9. Database Architecture (Two Systems)

### Supabase (Structured Data Layer)
- User accounts and authentication state
- User subscription records
- Generation records
- Preset definitions
- Global usage counters
- Credit transaction logs

### Cloudflare R2 (Binary File Storage)
- Generated output images (permanent storage at `/generated/{user_id}/{generation_id}/output.webp`)
- Temporary input images during active processing (deleted immediately after generation completes)

---

## 10. Scalability Design
- **API Statelessness**: The platform is stateless at the API layer.
- **Throttling**: A soft throttle is applied per user if a single user exceeds 10 generations in one hour.
- **Storage Limits**: Cloudflare R2 handles storage efficiently. The 10 GB ceiling is a developer-defined safety limit for cost control.

---

## 11. Security Overview
- **API Safety**: All API endpoints require a verified JWT token issued by Supabase Auth.
- **Data Protection**: User-uploaded reference images are treated as transient data and deleted right after.
- **User Safety**: Supabase Row Level Security (RLS) is applied to the database tables.
- **Payment Safety**: All payment processing is handled entirely by Stripe.

---

## 12. Stripe Payment System
- **Checkout Sessions**: Creating a Stripe Checkout Session for payments.
- **Webhooks**: Stripe handles all payment collections securely via cryptographically signed webhooks.
- **Credit Allocation**: Updated instantly based on Stripe webhooks for subscriptions, renewals, and add-on purchases.

*This document reflects the current production architecture of NexTxAi. Any changes to core systems, pricing logic, or infrastructure should be documented here to maintain accuracy for future development.*
