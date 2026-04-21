# NexTxAi — Complete System Documentation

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

### Why Multiple Models Exist

Different AI models have different strengths. Some are fast and cheap; others produce dramatically higher-quality results but cost significantly more per generation. The platform aggregates these models so users benefit from the best tool for each visual style, without needing to manage multiple subscriptions.

### How Model Selection Works

Users never select a model directly. Instead, each preset has an assigned `preferred_model` and a list of `fallback_models`. When a user selects a preset and generates, the backend reads the preset record from the database and routes the job to the correct model automatically. This keeps the interface simple and ensures the best model is always used for each style.

If the primary model fails, the system can fall back to an alternative model defined in the preset's fallback list.

### Differences Between Models

| Category | Examples | Speed | Cost | Quality |
|---|---|---|---|---|
| Basic | Gemini Flash, Standard OSS | Very fast | 1 credit | Solid |
| Mid-Tier | Nano Banana Pro, Flux 2 Pro | Moderate | 4–5 credits | High |
| Premium | Flux 2 Ultra, DALL-E 3 HD, Ideogram 3.0 | Slower | 6–9 credits | Maximum |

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

This keeps the megapixel count as consistent as possible across different aspect ratios, regardless of shape, which prevents users from getting disproportionate compute at equal credit cost.

### Resolution Restrictions

- Free users are locked to Standard quality only
- Ultra (4K) quality is only available to paid subscribers
- Premium models (those with high API cost) may have 4K disabled to protect the credit economy

---

## 5. Credit System

### What Credits Are

Credits are the internal currency of NexTxAi. Every image generation consumes a specific number of credits based on the AI model involved and the quality level selected. Credits are a unit that maps directly to real API compute cost: **1 credit = $0.01 of AI API cost**.

### How Users Get Credits

Users receive credits in two ways:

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

### How Costs Are Determined

The credit cost for any generation is a flat fixed value tied to the specific AI model being used. This replaced a more complex multiplier formula to create a predictable and loss-proof system.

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

### Why Costs Differ Between Models

Each model has a different real-world API cost from its provider. Models that produce higher-quality outputs require more compute, which costs more from the API provider. The platform passes this cost directly to the user in credit units, maintaining a consistent profit margin across all generations. The markup ensures the business remains sustainable at approximately 40–50% margin over raw API cost.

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

### What Users See

Users see only the preset's name, thumbnail, and category. The internal prompt, model assignment, and all technical parameters are invisible to the user and never returned in any API response.

### How Presets Influence Output

The preset drives three aspects of every generation:

1. **Visual style** — The hidden prompt tells the AI exactly how the output should look (lighting, tone, composition, color treatment)
2. **Model routing** — The preset's preferred model determines which AI engine processes the request, which affects quality and style fidelity
3. **Credit cost** — Since cost is model-dependent, the preset indirectly determines the base credit cost of a generation

### Why This Design Exists

Hiding prompts inside presets serves two purposes: it protects the intellectual property of curated styles, and it keeps the interface simple for non-technical users. Users benefit from professional-grade prompt engineering without needing to learn it.

---

## 8. Backend Architecture

### Request Flow Overview

The backend is a Next.js API route (`/api/generate`) that serves as the single entry point for all generation requests. The flow is sequential and strictly ordered.

### Step-by-Step Request Handling

**1. Authentication**
The first action is verifying the user's identity using a JWT token from the request. No generation proceeds without a confirmed authenticated user. The user ID is always read from the verified token, never from the request body.

**2. Input Parsing**
The API accepts a strict set of fields: `preset_id`, `image_url` (the base64 reference image), `quality`, and `aspect_ratio`. Any unexpected fields are ignored.

**3. Preset Resolution**
The backend fetches the matching preset record from Supabase using the `preset_id`. This is where the hidden prompt, model assignment, and other parameters are loaded. If the preset does not exist or is inactive, the request is rejected.

**4. Credit Validation**
The backend checks the user's subscription status and available credit balance. If the balance is insufficient for the selected model cost, the request is rejected with a clear error message. Free users are checked against their daily generation count.

**5. Global Limit Checks**
Two global platform limits are checked: total storage used across all users (10 GB ceiling) and total API requests (999,999 ceiling). If either is exceeded, the request is paused.

**6. Generation Record Creation**
A generation record is created in Supabase with a `pending` status. This acts as the job's tracking record for the rest of the process.

**7. Credit Deduction**
Credits are deducted from the user's balance using a database-level atomic function. This happens before the AI is called to prevent race conditions or double-spending.

**8. Input Image Upload (Temporary)**
The reference image is temporarily uploaded to Cloudflare R2 under a private path. This allows it to be referenced during AI processing.

**9. AI Execution**
The backend calls the AI model API (currently Google Imagen via a direct REST call) with the hidden prompt from the preset and the user's configuration parameters. The AI returns the generated image as a base64-encoded binary.

**10. Output Storage**
The generated image is uploaded to a permanent path in Cloudflare R2. The temporary input image is immediately deleted after the output is confirmed.

**11. Record Finalization**
The generation record in Supabase is updated with `status = completed`, the public image URL, file size, and processing time.

**12. Response**
The API returns a minimal response to the client: `generation_id`, `image_url`, `credits_used`, `credits_remaining`, and `processing_time_ms`. No internal data (prompt, model details, preset parameters) is ever returned.

### Error Handling and Retries

If the AI step fails, credits are automatically refunded and the generation record is updated. The system allows up to 3 retry attempts per generation before marking a job as permanently failed.

---

## 9. Database Architecture (Two Systems)

The platform uses two separate storage systems that work together. Each handles a different type of data with different requirements.

---

### Supabase (Structured Data Layer)

**What it stores:**
- User accounts and authentication state
- User subscription records (`plan`, `credits_used`, `credits_limit`, `status`)
- Generation records (one row per generation attempt, tracking status, model, resolution, cost, timing, and output URL)
- Preset definitions (name, slug, hidden prompt, model assignment, active status)
- Global usage counters (total request count, platform-level limits)
- Credit transaction logs

**Why it is used:**
Supabase provides a managed PostgreSQL database with built-in user authentication, row-level security, and the ability to run server-side database functions. It is the authoritative source of truth for all application state. If something is not recorded in Supabase, it does not exist from the application's perspective.

It handles fast relational queries needed for credit checks, user lookups, and job status updates. It also provides secure atomic database functions (`deduct_credits`, `grant_credits`) that prevent race conditions when multiple requests hit the API simultaneously.

---

### Cloudflare R2 (Binary File Storage)

**What it stores:**
- Generated output images (permanent storage at `/generated/{user_id}/{generation_id}/output.webp`)
- Temporary input images during active processing (deleted immediately after generation completes)

**Why it is used:**
R2 is Cloudflare's object storage service. It is optimized for storing and serving large binary files like images. Unlike Supabase (which is a database), R2 is not designed for relational data — it simply stores and retrieves files at a given path.

R2 is significantly cheaper than other cloud storage options for both storage capacity and outbound data transfer. It also connects natively to Cloudflare's global CDN, meaning generated images are served to users from a server close to them, resulting in fast load times worldwide.

**Why are both systems used together?**

Each system is used for what it is best at:
- Supabase manages all structured, relational data (users, credits, records, state)
- R2 handles large binary files (the actual images)

Storing image files directly in a PostgreSQL database would be extremely inefficient and expensive. Equally, using R2 as a data store for user accounts and generation logic would be impossible as it has no query capability. The two systems complement each other perfectly.

---

## 10. Scalability Design

### Handling More Users

The platform is stateless at the API layer. Because the Next.js backend does not store state in memory between requests, new instances can be added without any coordination. Vercel (the expected deployment platform) scales Next.js applications automatically by adding serverless function instances as traffic increases.

Supabase's PostgreSQL database scales vertically (more compute and memory) in the short term and can be configured with read replicas for handling high read traffic.

### Handling More Requests

The global request counter and storage ceiling are safety rails for the early development phase. As the platform grows, these limits are lifted or removed. The generation pipeline is designed to handle concurrent requests independently — each request is its own isolated process.

A soft throttle is applied per user: if a single user exceeds 10 generations in one hour, their requests are de-prioritized without being blocked. This prevents any one user from monopolizing compute resources during high-demand periods.

### Handling More Storage

Cloudflare R2 is billed purely on usage and has no hard upper limit imposed by the provider. The 10 GB ceiling is a developer-defined safety limit for cost control during early operation. As the platform grows, this limit is raised and storage costs are absorbed into pricing margins.

Each generated image is stored at a structured path (`/generated/{user_id}/{generation_id}`) which allows efficient per-user management and cleanup if needed.

### Future Optimizations

The architecture is designed with three future improvements in mind:
- **API contract negotiation** — Bulk API agreements with model providers to reduce per-call costs by 30–70%
- **Dynamic routing** — Automatically selecting cheaper models when quality requirements allow
- **Result caching** — Fingerprinting generation inputs to reuse cached outputs for identical or near-identical requests

---

## 11. Security Overview

### API Safety

All API endpoints require a verified JWT token issued by Supabase Auth. The user's identity is extracted from the signed token, not from the request body. This means a client cannot impersonate another user by modifying their request payload.

The hidden prompts stored inside presets are never returned to the frontend in any API response. They exist only on the server and in the database. This protects the intellectual property embedded in preset definitions.

### Data Protection

User-uploaded reference images are treated as transient data. They are temporarily stored in a private (non-public) R2 path during processing and deleted immediately after the output image is confirmed. The platform does not retain any original user images.

The Supabase `supabase-admin` client used in the backend is initialized with the service role key, which is never exposed to the client. The public-facing Supabase client uses only the anonymous public key, which is limited to specific permitted operations.

### User Safety

Supabase Row Level Security (RLS) is applied to the database tables. This ensures users can only read their own generation records, subscription data, and files. A user cannot query or access another user's data, even if they craft a direct database query.

### Payment Safety

All payment processing is handled entirely by Stripe. The platform never handles, stores, or transmits raw card numbers or banking information. Payment status is communicated to the platform exclusively through cryptographically signed Stripe webhook events. The webhook signature is verified before any database operation is performed, preventing fake or replayed payment events from granting credits.

---

## 12. Stripe Payment System

### How Stripe Works in the System

Stripe manages all payment collection, subscription lifecycle, and one-time purchases. The platform integrates Stripe in two modes: checkout sessions for initiating payment, and webhooks for confirming and acting on completed payments.

### How Payments Are Processed

When a user selects a plan or credit pack on the pricing page, the frontend calls a backend route that creates a Stripe Checkout Session. The user is redirected to Stripe's hosted payment page, where they enter payment details. Stripe handles the entire payment flow securely.

After the payment is completed, the user is redirected back to the platform dashboard.

### How Credits and Subscriptions Are Updated After Payment

Once a payment is confirmed by Stripe, it sends a signed webhook event to the platform's `/api/stripe/webhook` endpoint. The backend verifies the event signature, identifies the type of event (new subscription, renewal, one-time purchase, cancellation), and updates the user's record in Supabase accordingly.

**On new subscription or renewal:** The user's `credits_limit` is set to the plan's credit allocation and `credits_used` is reset to zero.

**On add-on purchase:** The purchased credits are added to the user's existing `credits_limit`.

**On subscription cancellation:** The user's account is downgraded to the free tier. Their `credits_limit` is reduced to the free allowance (60 credits per month, applied as 2 generations per day).

**Credit allocation by plan:**

| Plan | Monthly Price | Credits Per Cycle |
|---|---|---|
| Free | $0 | 60 (2/day cap) |
| Starter | $4.99 | 250 |
| Pro | $9.99 | 550 |
| Agency | $19.99 | 1,200 |
| Ultimate | $39.99 | 2,600 |

**Add-on credit packs:**

| Pack | Price | Credits |
|---|---|---|
| Small | $4.99 | 495 |
| Medium | $9.99 | 1,000 |
| Large | $19.99 | 2,050 |

All Stripe payment logic is idempotent. If the same webhook event is received more than once, the system processes it only once, preventing duplicate credit grants.

---

*This document reflects the current production architecture of NexTxAi. Any changes to core systems, pricing logic, or infrastructure should be documented here to maintain accuracy for future development.*
