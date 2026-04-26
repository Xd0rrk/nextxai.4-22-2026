# Cinematic Upscale Pro - Technical Reverse-Engineering Report

## 1. Preset Core Structure

### What this preset is
"Cinematic Upscale Pro" is a premium image transformation preset designed to perform ultra-high-definition upscaling while strictly preserving the subject's identity, anatomy, and environment. It enhances micro-details (like skin texture, hair, and lighting) to create a studio-quality cinematic output without altering the composition.

### How the preset is defined & stored
The preset is defined as a row in the Supabase PostgreSQL `presets` table. It was initially injected via a backend script (`scripts/create_preset.ts`) and contains core execution rules.

### How the preset connects to the model
The preset maps to the internal model ID `nano-banana-pro`. If that model fails, it falls back sequentially to `flux-1.1-pro`. These IDs are routed to specific vendor APIs.

### Static or Dynamic
The core system prompt and model selection are **static** (fetched from the database). The execution, however, is **dynamic**—the user’s aspect ratio, resolution tier, and base64 reference image are injected at runtime into a secondary user-instruction layer.

### How the preset modifies model behavior and output quality
The preset uses a highly prescriptive system prompt (hidden from the client) that restricts the AI from hallucinating new elements, forcing it instead to refine existing pixels. Output quality is further enforced server-side using the `sharp` library to resize the raw generation to exact target dimensions using the `lanczos3` scaling kernel.

---

## 2. Gemini Nano Banana Pro API Integration

### Integration Details
- **API Endpoint:** `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-image-preview:generateContent`
- **Internal Mapping:** The internal alias `nano-banana-pro` is mapped to `gemini-3-pro-image-preview` in `lib/ai-clients/google-client.ts`.
- **Authentication Method:** Query parameter `?key=${process.env.GOOGLE_AI_API_KEY}`. The key is strictly server-side.
- **Headers:** `Content-Type: application/json`
- **Response Format:** Base64 image payload embedded inside a JSON schema.
- **Streaming Support:** No token streaming for images. The frontend uses a fast-polling fallback (`/api/generate/status/[id]`) if the request takes too long.
- **Token Handling:** Image generation relies on multimodal inputs, passing the reference image as `inline_data`.

### Raw Request Example
```json
{
  "system_instruction": {
    "parts": [{
      "text": "Upgrade the uploaded image into a pristine, ultra-high-definition cinematic version while preserving the subject with absolute fidelity..."
    }]
  },
  "contents": [
    {
      "role": "user",
      "parts": [
        {
          "text": "Transform the reference image using the full system configuration. Output format: square (1:1) at 2048x2048px. Quality tier: High. Honour every aspect of the system instructions to produce a cohesive, high-fidelity result. Target dimensions: 2048x2048px."
        },
        {
          "inline_data": {
            "mime_type": "image/jpeg",
            "data": "<BASE64_STRING>"
          }
        }
      ]
    }
  ],
  "generationConfig": {
    "temperature": 0.7,
    "responseModalities": ["TEXT", "IMAGE"]
  }
}
```

### Raw Response Example
```json
{
  "candidates": [
    {
      "content": {
        "parts": [
          {
            "inlineData": {
              "mimeType": "image/jpeg",
              "data": "<NEW_BASE64_STRING>"
            }
          }
        ]
      }
    }
  ]
}
```

---

## 3. Input Processing Pipeline

**Sequence Flow:**
User Input → React Crop → Base64 Encode → API POST → Prompt Builder → Preset Layer → Google API

1. **User Input:** User uploads an image via a drag-and-drop holographic UI, crops the image if necessary, and selects Quality (e.g., HD) and Aspect Ratio (e.g., 16:9).
2. **Validation:** Frontend enforces an image mime-type check and a 10MB size limit.
3. **Normalization:** Image is converted to a base64 string.
4. **API Request:** Sent to `POST /api/generate`.
5. **Prompt Variables:** The backend maps the quality string (`hd`) and aspect ratio (`16:9`) to exact pixel dimensions (e.g., 2688x1536).
6. **Preset Instructions:** Fetches the hidden system prompt from Supabase using the preset ID.
7. **Execution Pipeline:** Inputs are packed into the `GoogleClientInput` payload and passed to `routeToModel`.

---

## 4. Backend Processing

- **Framework:** Next.js App Router (`app/api/generate/route.ts`).
- **Route Handling:** The single POST endpoint validates auth, fetches preset data, deducts credits, executes AI logic, and uploads the output.
- **Middleware/Auth:** Verifies Supabase JWT token server-side (`getAuthUser`).
- **Credit Logic:** Uses a dynamic "True-Value Compute" system. Cost = `ceil(base_model_cost * resolution_multiplier * aspect_multiplier)`.
- **API Dispatch:** `lib/ai-clients/model-router.ts` sequentially attempts the `preferred_model`. If it fails, it iterates through `fallback_models`.
- **Image Processing:** Uses `sharp` to explicitly resize the Gemini output to exact dimensions, cropping it (`fit: 'cover'`) and encoding as JPEG 95% to save bandwidth.
- **Storage:**
  - Temporarily uploads input base64 to Cloudflare R2.
  - Deletes input from R2 immediately after generation (strict privacy cleanup).
  - Uploads the final generated image to R2 (`generated/{userId}/{genId}/output.webp`).
- **Error Handling:** If the AI call fails or R2 upload fails, the backend triggers an RPC call to refund the exact credit amount and marks the `generations` table row as `failed`.

---

## 5. Database Architecture

**Database Type:** PostgreSQL (managed by Supabase).

### Table: `presets`
| Field Name | Type | Purpose | Example |
|---|---|---|---|
| `id` | UUID | Primary key identifier | `d1234...` |
| `name` | String | Human-readable name | `"Cinematic Upscale Pro"` |
| `slug` | String | URL-friendly identifier | `"cinematic-upscale-pro"` |
| `category` | String | Defines base credit cost | `"premium"` |
| `prompt` | Text | Hidden system instruction | `"Upgrade the uploaded image..."` |
| `preferred_model` | String | Internal routing ID | `"nano-banana-pro"` |
| `fallback_models` | Array<String> | Failover routing IDs | `["nano-banana-pro", "flux-1.1-pro"]` |

### Table: `generations`
Tracks the history and current status of generations.
| Field Name | Type | Purpose | Example |
|---|---|---|---|
| `id` | UUID | Unique generation ID | `a456...` |
| `user_id` | UUID | Owner | `uid-123...` |
| `status` | String | State machine | `"completed"`, `"pending"`, `"failed"` |
| `model_used` | String | Auditing (never returned to UI) | `"gemini-3-pro-image-preview"` |
| `credits_used` | Int | Real deduction amount | `6` |
| `image_url` | String | Permanent R2 output link | `"https://cdn.../output.webp"` |

---

## 6. Prompt Template Engine

The template engine strictly separates system instructions from user variables to prevent prompt injection and maintain stylistic consistency.

**System Prompt (Hidden in DB):**
> "Upgrade the uploaded image into a pristine, ultra-high-definition cinematic version while preserving the subject with absolute fidelity. The person's identity, facial anatomy, expression, body posture, clothing, accessories, environment, framing, and overall composition must remain completely unchanged. Do not modify, reinterpret, replace, or introduce any new visual elements. Reconstruct and refine micro-level details including precise facial contours, authentic skin texture with naturally visible pores, individually defined hair strands, sharp and lifelike eyes, and clean, well-resolved edges throughout the image. Enhance dynamic range, contrast, and dimensional depth using balanced, studio-quality cinematic lighting."

**User Prompt (Generated in Code):**
> "Transform the reference image using the full system configuration. Output format: <ASPECT_LABEL> at <WIDTH>x<HEIGHT>px. Quality tier: <QUALITY_LABEL>. Honour every aspect of the system instructions to produce a cohesive, high-fidelity result. Target dimensions: <WIDTH>x<HEIGHT>px."

---

## 7. Frontend Integration

- **UI Location:** `/dashboard/presets/[presetId]/page.tsx`
- **State Management:** React `useState` hooks to manage files, cropping data, and network status (`idle`, `generating`, `completed`, `failed`).
- **Aspect Ratio Matrix:** A highly advanced UI component containing preset sizes and a custom slider.
- **Request Flow:** When "Generate" is clicked, it POSTs base64 data to `/api/generate`.
- **Response Handling:**
  - *Success (Fast):* Backend returns a `data:` URI (`image_data`) for instantaneous display and an R2 URL for long-term storage.
  - *Success (Slow):* If the backend defers, the frontend begins polling `/api/generate/status/[id]` every 2 seconds.
- **Rendering:** Outputs are displayed using Framer Motion with a "cinematic blur reveal" transition (`filter: blur(20px)` fading to `blur(0px)`).

---

## 8. Output Processing Data Flow

1. **Raw Model Output:** Gemini API returns a base64 string (often at ~1024px regardless of prompt).
2. **Resizing Layer:** The backend converts the base64 to a Node `Buffer`, passes it to `sharp`, and explicitly scales it to the user's requested resolution (e.g., 2048x2048 for 2K).
3. **Format Conversion:** `sharp` re-encodes the image to JPEG at 95% quality for optimal bandwidth vs. fidelity.
4. **Cloud Storage:** Buffer uploaded to Cloudflare R2 via `PutObjectCommand`.
5. **UI Rendering:** The Next.js frontend injects the base64 data directly into an `<Image>` tag with an unblurring animation.

---

## 9. Cinematic Upscale Logic

The "Cinematic Upscale Pro" effect relies on three pillars:
1. **Model Capability:** The use of `gemini-3-pro-image-preview` ensures state-of-the-art photorealism.
2. **Strict Prompting:** By explicitly commanding "Do not modify, reinterpret, replace, or introduce any new visual elements," the AI acts as an enhancer rather than a generator. Words like "authentic skin texture with naturally visible pores" force the model to add micro-detail hallucination (upscaling).
3. **Lanczos3 Interpolation:** Server-side `sharp` scaling uses the `lanczos3` kernel, which maintains edge sharpness far better than standard bicubic interpolation when stretching the AI's native output.

---

## 10. Reusable Preset Blueprint

To duplicate this architecture for new presets (e.g., "Anime Style", "Product Photography"):

1. **Create Database Record:** Insert a new row in the `presets` table.
   - Set `slug` to `my-new-preset`.
   - Set `prompt` to the specific aesthetic rules.
   - Define `preferred_model` (e.g., `dall-e-3-hd` or `flux-2-pro`).
2. **Update Cost Mapping (Optional):** If adding a new model, map it in `lib/constants/pricing.ts` (`MODEL_COST_TABLE`) and verify API routing in `lib/ai-clients/model-router.ts`.
3. **Frontend Automation:** The frontend dynamically renders any preset marked `is_active: true`, so no frontend code changes are needed to deploy new presets.

---

## 11. Project File Structure

```text
/app/api/generate/route.ts        # Main backend generation orchestrator
/app/api/presets/route.ts         # Preset fetch logic
/app/dashboard/presets/page.tsx   # Preset library frontend
/app/dashboard/presets/[id]/page.tsx # Preset workspace (cropping, polling, generation)
/lib/ai-clients/model-router.ts   # Fallback router and prompt builder
/lib/ai-clients/google-client.ts  # Gemini API integration wrapper
/lib/constants/pricing.ts         # Credit calculation and security gates
/scripts/create_preset.ts         # DB injection script for new presets
```

---

## 12. Full Data Flow Diagram

```text
[ User Interface ]
  1. Uploads Image -> Cropped via ReactCrop
  2. Selects Quality (2K) & Aspect (16:9)
  3. Clicks Generate
       |
[ Next.js API (/api/generate) ]
  4. Auth check (Supabase JWT)
  5. Fetch Preset hidden prompt
  6. Deduct Credits (Supabase RPC)
  7. Upload Input to Temp R2
       |
[ Model Router ]
  8. Build System Prompt & User Instruction
  9. Select 'gemini-3-pro-image-preview'
       |
[ Google API ]
  10. Generate Content (Multimodal)
  11. Return Raw Base64
       |
[ Output Processing ]
  12. Sharp.js: Resize to 2688x1536 (Lanczos3)
  13. Upload Output to R2
  14. Delete Temp Input from R2
  15. Update generation record status = 'completed'
       |
[ User Interface ]
  16. Receive Base64 Data URI
  17. Render with Cinematic Blur Unveil
```

## 13. Optimization Recommendations

1. **Webhook Processing:** Relying on client polling (`setInterval`) for long generations can drop connections. Implementing a WebSocket (via Supabase Realtime) would make status updates instantaneous and reduce API polling load.
2. **Output Formatting:** Switching the `sharp` output from `JPEG 95%` to `WebP` or `AVIF` could yield a 30-50% reduction in file size for the exact same visual quality, reducing Cloudflare egress costs and speeding up client load times.
3. **Native Model Resolutions:** Instead of forcing `sharp` to stretch the Gemini output to exact aspect ratios, it is beneficial to calculate the nearest native bucket resolution supported by the model (if applicable) to avoid pixel interpolation artifacts.
