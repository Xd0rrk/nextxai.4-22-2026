# NexTxAi — Backend Agent Instructions: Google Model Integration

> **Platform:** NexTxAi — Next.js / Vercel / Supabase / Cloudflare R2 / Stripe  
> **Task:** Integrate and correctly route four Google AI models within the existing `/api/generate` pipeline  
> **Active models:** Gemini 2.5 Flash · Gemini Image · Nano Banana Pro · Nano Banana 2  
> **Tiers:** Standard · Premium  
> **Scope:** Minimal, isolated, non-breaking. Do not touch auth, credit, Stripe, or storage logic.

---

## ⛔ HARD GATE — DO NOT WRITE ANY CODE UNTIL THIS IS COMPLETE

You must locate and verify the following values **directly from the existing codebase** before implementing anything.

Do not guess. Do not invent. Do not use placeholder strings.  
If any value cannot be confirmed from the codebase, **stop and report what is missing**.

---

### VERIFICATION CHECKLIST

Inspect the following locations in order:

| What to inspect | Where to look |
|---|---|
| Existing AI API call | `/api/generate` — find the current external fetch/HTTP call to any AI provider |
| Environment files | `.env.local`, `.env`, Vercel project env — list every `*_API_KEY`, `*_MODEL*`, `*_ENDPOINT*` variable |
| Provider adapter files | Any file in `/lib/`, `/services/`, `/utils/`, `/ai/` that contains `fetch`, `generateContent`, or model identifiers |
| Database model table | Supabase `presets` table — read `preferred_model` and `fallback_models` values across all rows |
| Credit cost mapping | Find where credit cost is calculated per model — any switch/map/object keyed by model name |
| Tier mapping | Find where Standard vs Premium is determined — any field, flag, or column that distinguishes tier |

---

### VALUES TO CONFIRM BEFORE PROCEEDING

For each model, you must extract the exact string used in the system today:

```
[ ] Gemini 2.5 Flash
    - model string (exact):         ________________
    - endpoint (exact URL):         ________________
    - tier:                         Standard / Premium
    - credit cost:                  ________________
    - accepts image input:          Yes / No
    - returns image output:         Yes / No

[ ] Gemini Image
    - model string (exact):         ________________
    - endpoint (exact URL):         ________________
    - tier:                         Standard / Premium
    - credit cost:                  ________________
    - accepts image input:          Yes / No
    - returns image output:         Yes / No

[ ] Nano Banana Pro
    - model string (exact):         ________________
    - endpoint (exact URL):         ________________
    - tier:                         Standard / Premium
    - credit cost:                  ________________
    - accepts image input:          Yes / No
    - returns image output:         Yes / No

[ ] Nano Banana 2
    - model string (exact):         ________________
    - endpoint (exact URL):         ________________
    - tier:                         Standard / Premium
    - credit cost:                  ________________
    - accepts image input:          Yes / No
    - returns image output:         Yes / No
```

**Also confirm:**
```
[ ] Which Supabase column or field identifies a preset as Standard vs Premium
[ ] Whether Standard/Premium is set on the preset record or the model record
[ ] Whether free users are restricted by tier, model cost, or both
[ ] API key variable names for each provider (e.g. GEMINI_API_KEY, GOOGLE_AI_KEY)
```

**Only after every checkbox above is filled** may you proceed to implementation.  
If you cannot fill a value from the codebase, output a report in this format and stop:

```
BLOCKED — Missing values:
- Nano Banana Pro: model string not found in codebase
- Nano Banana 2: endpoint not found in any env file
Action required: these must be provided before implementation can continue.
```

---

## SYSTEM ARCHITECTURE (do not modify this — read only)

### Entry Point

```
POST /api/generate
```

**Accepted input (strict — ignore all other fields):**
```ts
{
  preset_id:    string;   // fetches preset from Supabase
  image_url:    string;   // base64-encoded reference image
  quality:      "standard" | "hd" | "ultra";
  aspect_ratio: "1:1" | "16:9" | "4:3" | "4:5" | "2:3" | "9:16" | "21:9";
}
```

**User identity:** Always from verified Supabase JWT. Never from request body.

---

### Existing 13-Step Pipeline

```
1.  Verify JWT → extract user_id
2.  Parse input → preset_id, image_url, quality, aspect_ratio
3.  Fetch preset from Supabase → hidden_prompt, preferred_model, fallback_models, is_active, tier
4.  Validate credits → user_subscriptions: credits_limit - credits_used
5.  Check global limits → storage ceiling (10 GB) + request ceiling (999,999)
6.  Create generation record → Supabase generations table, status: "pending"
7.  Deduct credits atomically → DB function: deduct_credits(user_id, amount)
8.  Upload reference image → R2 temp private path
9.  ★ CALL AI MODEL  ← YOUR IMPLEMENTATION LIVES HERE ONLY
10. Upload output image → R2: /generated/{user_id}/{generation_id}/output.webp
11. Delete temp input image from R2
12. Update generation record → status: "completed", image_url, file_size, processing_time_ms, model_used
13. Return to client → { generation_id, image_url, credits_used, credits_remaining, processing_time_ms }
```

**You own step 9 only.** Do not alter steps 1–8 or 10–13 unless a direct type conflict requires it — document why if so.

---

### Supabase Tables (real schema — do not modify)

**`presets`**
```ts
{
  id:               string;
  name:             string;
  slug:             string;
  category:         string;
  hidden_prompt:    string;    // never sent to frontend
  preferred_model:  string;    // AI model identifier — must match verified string
  fallback_models:  string[];  // ordered list — try in sequence on failure
  is_active:        boolean;
  // tier field: confirm exact column name from DB
}
```

**`user_subscriptions`**
```ts
{
  user_id:       string;
  plan:          string;
  credits_limit: number;
  credits_used:  number;
  status:        string;
}
```

**`generations`**
```ts
{
  id:                 string;
  user_id:            string;
  preset_id:          string;
  status:             "pending" | "completed" | "failed";
  model_used:         string;   // write verified model string here at step 12
  resolution:         string;
  credits_cost:       number;
  image_url:          string | null;
  file_size:          number | null;
  processing_time_ms: number | null;
  created_at:         string;
}
```

**Atomic DB functions (already exist — do not rewrite):**
- `deduct_credits(user_id, amount)` — step 7
- `grant_credits(user_id, amount)` — refund on failure

---

### Resolution Map (already exists — do not rewrite)

| Aspect Ratio | Standard (1×) | HD (1.5×) | Ultra (2×) |
|---|---|---|---|
| 1:1 | 1024×1024 | 1536×1536 | 2048×2048 |
| 16:9 | 1344×768 | 2016×1152 | 2688×1536 |
| 9:16 | 768×1344 | 1152×2016 | 1536×2688 |
| 4:3 | 1152×864 | 1728×1296 | 2304×1728 |
| 4:5 | 896×1120 | 1344×1680 | 1792×2240 |
| 2:3 | 832×1248 | 1248×1872 | 1664×2496 |
| 21:9 | 1536×640 | 2304×960 | 3072×1280 |

---

## IMPLEMENTATION ARCHITECTURE

Build these three components in order. Use verified values only.

---

### Component 1 — Individual Model Clients

Create one file per model provider. Each file is stateless and has zero knowledge of presets, credits, or users.

**File structure:**
```
lib/
  ai-clients/
    google/
      gemini-flash.ts       ← Gemini 2.5 Flash client
      gemini-image.ts       ← Gemini Image client
      nano-banana-pro.ts    ← Nano Banana Pro client
      nano-banana-2.ts      ← Nano Banana 2 client
    model-router.ts         ← single routing entry point
```

**Each client must follow this contract:**

```ts
// Shared input type for all Google model clients
export type GoogleModelInput = {
  modelString:            string;   // verified model identifier — passed in by router
  endpoint:               string;   // verified API endpoint — passed in by router
  apiKey:                 string;   // from process.env — passed in by router
  systemPrompt:           string;   // preset.hidden_prompt
  userInstruction:        string;   // built from quality + aspect_ratio
  referenceImageBase64:   string;   // base64, no data-URI prefix
  referenceImageMimeType: string;   // "image/jpeg" | "image/png" | "image/webp"
};

export type GoogleModelOutput = {
  imageBase64: string;
  mimeType:    string;
};
```

Each client function accepts `GoogleModelInput` and returns `GoogleModelOutput`.  
If the API contract for a specific model differs (e.g. different request body shape), handle it inside that model's file only — do not bleed differences into the router.

**Error handling inside every client:**
```ts
// On network failure:
console.error("[ModelName] Network error:", err);
throw new Error("AI service unreachable");

// On non-OK response:
console.error("[ModelName] API error:", res.status, await res.text());
throw new Error("AI service returned an error");

// On unexpected response shape:
console.error("[ModelName] Unexpected response:", JSON.stringify(json));
throw new Error("AI service returned an unexpected response format");
```

Never log API keys. Never throw provider names or model strings in user-facing errors.

---

### Component 2 — Model Router

Single entry point for all AI calls from `/api/generate`.  
Reads `preferred_model` → attempts it → falls back through `fallback_models` on failure.  
Handles Standard vs Premium tier enforcement.

```ts
// lib/ai-clients/model-router.ts

// ─── MODEL REGISTRY ───────────────────────────────────────────────────────────
// Populate with verified values from codebase verification step.
// Do not hardcode values here until verification is complete.

type ModelConfig = {
  modelString: string;       // verified — from codebase
  endpoint:    string;       // verified — from codebase
  envKeyName:  string;       // e.g. "GEMINI_API_KEY" — verified from .env
  tier:        "standard" | "premium";
  creditCost:  number;       // verified — from credit logic
  supportsImageInput:  boolean;
  supportsImageOutput: boolean;
};

// ⚠ Fill these values only after completing the verification checklist above
const MODEL_REGISTRY: Record<string, ModelConfig> = {
  // "[verified-model-string]": {
  //   modelString: "[verified-model-string]",
  //   endpoint:    "[verified-endpoint-url]",
  //   envKeyName:  "[verified-env-key-name]",
  //   tier:        "standard" | "premium",
  //   creditCost:  [verified-credit-cost],
  //   supportsImageInput:  true | false,
  //   supportsImageOutput: true | false,
  // },
};

// ─── TIER ENFORCEMENT ─────────────────────────────────────────────────────────
// Standard presets may only use Standard-tier models.
// Premium presets may use both Standard and Premium-tier models.
// Free users are blocked from Premium models regardless of preset.

export type RouterInput = {
  preferredModel:  string;
  fallbackModels:  string[];
  presetTier:      "standard" | "premium";   // from preset record
  userPlan:        string;                   // from user_subscriptions.plan
  systemPrompt:    string;
  userInstruction: string;
  referenceImageBase64:   string;
  referenceImageMimeType: string;
};

export type RouterOutput = {
  imageBase64: string;
  mimeType:    string;
  modelUsed:   string;   // write to generations.model_used at step 12
};

export async function routeToModel(input: RouterInput): Promise<RouterOutput> {
  const candidates = [input.preferredModel, ...input.fallbackModels];
  const isFreeUser = input.userPlan === "free";   // confirm "free" string from DB

  for (const modelId of candidates) {
    const config = MODEL_REGISTRY[modelId];

    if (!config) {
      console.warn(`[ModelRouter] No config registered for model: ${modelId}. Skipping.`);
      continue;
    }

    // Tier enforcement
    if (isFreeUser && config.tier === "premium") {
      console.warn(`[ModelRouter] Free user blocked from premium model: ${modelId}. Skipping.`);
      continue;
    }

    if (input.presetTier === "standard" && config.tier === "premium") {
      console.warn(`[ModelRouter] Standard preset cannot use premium model: ${modelId}. Skipping.`);
      continue;
    }

    const apiKey = process.env[config.envKeyName];
    if (!apiKey) {
      console.error(`[ModelRouter] Env key ${config.envKeyName} not set. Skipping ${modelId}.`);
      continue;
    }

    try {
      // Import and call the correct client based on verified model identity
      // Replace the comment below with actual client calls once clients are built
      // Example structure (do not fill until clients exist):
      //
      // const { callGeminiFlash } = await import("./google/gemini-flash");
      // const result = await callGeminiFlash({ modelString: config.modelString, endpoint: config.endpoint, apiKey, ... });
      // return { ...result, modelUsed: modelId };

      throw new Error(`Client for model ${modelId} not yet implemented`);

    } catch (err) {
      console.error(`[ModelRouter] Model ${modelId} failed:`, err);
      // Continue to next fallback
    }
  }

  throw new Error("All model options exhausted. Generation could not be completed.");
}
```

---

### Component 3 — Integration Point in `/api/generate`

Replace the existing AI call (step 9) with:

```ts
// /api/generate — step 9 only

import { routeToModel } from "@/lib/ai-clients/model-router";

// Derive resolution from quality + aspect_ratio using existing resolution map
const userInstruction = buildUserInstruction(quality, aspect_ratio);
// ^ use or create a helper that reads from the existing resolution mapping

let aiResult: RouterOutput;
try {
  aiResult = await routeToModel({
    preferredModel:         preset.preferred_model,
    fallbackModels:         preset.fallback_models ?? [],
    presetTier:             preset.tier,             // confirm exact column name
    userPlan:               subscription.plan,       // from user_subscriptions
    systemPrompt:           preset.hidden_prompt,
    userInstruction,
    referenceImageBase64:   parsedImageBase64,       // already extracted earlier in pipeline
    referenceImageMimeType: detectedMimeType,        // already detected earlier in pipeline
  });
} catch (err) {
  // Follow existing error pattern exactly:
  await supabaseAdmin.rpc("grant_credits", { user_id: userId, amount: creditCost });
  await supabaseAdmin
    .from("generations")
    .update({ status: "failed" })
    .eq("id", generationId);
  return NextResponse.json(
    { error: "Generation failed. Your credits have been refunded." },
    { status: 500 }
  );
}

// Step 10: aiResult.imageBase64 → R2 upload
// Step 12: write aiResult.modelUsed → generations.model_used
```

---

## SECURITY RULES (non-negotiable)

| Rule | Where enforced |
|---|---|
| `hidden_prompt` never leaves server | Step 13 response — confirmed absent |
| `preferred_model` / `modelUsed` never in client response | Step 13 response — confirmed absent |
| API keys never logged | Inside each model client — use `console.error("msg")` only |
| API keys sourced only from `process.env` | Inside model-router.ts only — never hardcoded |
| User ID from JWT only | Step 1 — never re-read from body |
| Temp input images deleted after generation | Step 11 — already in pipeline, do not remove |
| Provider name never in error response | Generic strings only: "Generation failed." |

---

## AGENT CONSTRAINTS

1. **Do not** write any model string, endpoint, or credit cost that was not confirmed from the codebase
2. **Do not** touch steps 1–8 or 10–13 of the pipeline unless a direct type conflict forces it
3. **Do not** put preset logic, credit logic, or user logic inside model client files
4. **Do not** create per-preset AI files — one client per model only
5. **Do not** return any of these to the frontend: `model_used`, `preferred_model`, `hidden_prompt`, provider name, tier
6. **Do** fill `MODEL_REGISTRY` only with verified values
7. **Do** write `aiResult.modelUsed` to `generations.model_used` at step 12
8. **Do** follow the existing failure pattern: refund → update record → generic error
9. **Do** report blockers immediately rather than proceeding with unverified values

---

## COMPLETION CHECKLIST

- [ ] Verification checklist fully completed — all model strings confirmed from codebase
- [ ] `MODEL_REGISTRY` populated with verified values only
- [ ] One client file per model — no shared state, no preset logic inside
- [ ] `routeToModel` is the only function called from `/api/generate` for AI execution
- [ ] Tier enforcement blocks free users from premium models
- [ ] Tier enforcement blocks standard presets from premium models
- [ ] API keys sourced from `process.env` only, referenced only inside model-router.ts
- [ ] All four model clients handle their own response parsing independently
- [ ] Credit refund + generation status update fire correctly on any AI failure
- [ ] `aiResult.modelUsed` written to `generations` record at step 12
- [ ] Frontend response contains only: `generation_id`, `image_url`, `credits_used`, `credits_remaining`, `processing_time_ms`
- [ ] No internal values (model names, provider, prompts, tier) present in any client-facing response