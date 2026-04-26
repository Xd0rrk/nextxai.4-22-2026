# Nano Banana Preset - Technical Explanation

## 1. Preset Core Structure

### What this preset is
"Nano Banana" (internally often mapped to the **Cinematic Upscale Pro** preset) is a premium image transformation preset designed to perform ultra-high-definition upscaling while strictly preserving the subject's identity, anatomy, and environment. It enhances micro-details (like skin texture, hair, and lighting) to create a studio-quality cinematic output without altering the composition.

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
- **Credit Logic:** Uses a dynamic "True-Value Compute" system. Cost = `ceil(base_model_cost * resolution_multiplier * aspect_multiplier)`.
- **API Dispatch:** `lib/ai-clients/model-router.ts` sequentially attempts the `preferred_model`. If it fails, it iterates through `fallback_models`.
- **Image Processing:** Uses `sharp` to explicitly resize the Gemini output to exact dimensions, cropping it (`fit: 'cover'`) and encoding as JPEG 95% to save bandwidth.
- **Storage:** Temporarily uploads input base64 to Cloudflare R2, then deletes it after generation. The final image is stored at `generated/{userId}/{genId}/output.webp`.

---

## 5. Prompt Template Engine

The template engine strictly separates system instructions from user variables to prevent prompt injection and maintain stylistic consistency.

**System Prompt (Hidden in DB):**
> "Upgrade the uploaded image into a pristine, ultra-high-definition cinematic version while preserving the subject with absolute fidelity. The person's identity, facial anatomy, expression, body posture, clothing, accessories, environment, framing, and overall composition must remain completely unchanged. Do not modify, reinterpret, replace, or introduce any new visual elements. Reconstruct and refine micro-level details including precise facial contours, authentic skin texture with naturally visible pores, individually defined hair strands, sharp and lifelike eyes, and clean, well-resolved edges throughout the image. Enhance dynamic range, contrast, and dimensional depth using balanced, studio-quality cinematic lighting."

**User Prompt (Generated in Code):**
> "Transform the reference image using the full system configuration. Output format: <ASPECT_LABEL> at <WIDTH>x<HEIGHT>px. Quality tier: <QUALITY_LABEL>. Honour every aspect of the system instructions to produce a cohesive, high-fidelity result. Target dimensions: <WIDTH>x<HEIGHT>px."

---

## 6. Output Processing Data Flow

1. **Raw Model Output:** Gemini API returns a base64 string (often at ~1024px regardless of prompt).
2. **Resizing Layer:** The backend converts the base64 to a Node `Buffer`, passes it to `sharp`, and explicitly scales it to the user's requested resolution (e.g., 2048x2048 for 2K).
3. **Format Conversion:** `sharp` re-encodes the image to JPEG at 95% quality for optimal bandwidth vs. fidelity.
4. **Cloud Storage:** Buffer uploaded to Cloudflare R2 via `PutObjectCommand`.
5. **UI Rendering:** The Next.js frontend injects the base64 data directly into an `<Image>` tag with an unblurring animation.

---

## 7. Cinematic Upscale Logic

The "Nano Banana" (Cinematic Upscale Pro) effect relies on three pillars:
1. **Model Capability:** The use of `gemini-3-pro-image-preview` ensures state-of-the-art photorealism.
2. **Strict Prompting:** By explicitly commanding "Do not modify, reinterpret, replace, or introduce any new visual elements," the AI acts as an enhancer rather than a generator. Words like "authentic skin texture with naturally visible pores" force the model to add micro-detail hallucination (upscaling).
3. **Lanczos3 Interpolation:** Server-side `sharp` scaling uses the `lanczos3` kernel, which maintains edge sharpness far better than standard bicubic interpolation when stretching the AI's native output.
