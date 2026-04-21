# API Reference

## Endpoints

### `POST /api/generate`
The single entry point for all image generation requests.

**Flow:**
1. Verifies the user's identity via JWT.
2. Parses input and resolves the preset.
3. Calculates exact credit cost.
4. Performs gating checks (Free tier block, 4K limits, Credit balance).
5. Deducts credits from Supabase.
6. Calls the AI Model Router (`lib/ai-clients/model-router.ts`).
7. Stores output to Cloudflare R2.
8. Returns the output URL.

**Request Example:**
```json
{
  "preset_id": "uuid-of-preset",
  "image_url": "base64-encoded-image-data",
  "quality": "standard", // 'standard' (1K), 'hd' (2K), 'ultra' (4K)
  "aspect_ratio": "16:9" // '1:1', '16:9', '4:3', '4:5', '2:3', '9:16', '21:9'
}
```

**Response Example:**
```json
{
  "generation_id": "uuid-of-generation",
  "image_url": "https://cdn.example.com/dev/user_id/generated/gen_id.webp",
  "credits_used": 5,
  "credits_remaining": 245,
  "processing_time_ms": 3450
}
```
*Note: Internal data (prompt, internal model IDs) is never returned to the client.*

### `POST /api/stripe/webhook`
Handles Stripe subscription renewals, purchases, and cancellations to securely allocate credits via database RPC.

## Models and Pricing Integration
The platform uses an un-gated "True-Value Compute" credit model. `1 Credit = $0.01` of API cost.

**AI Model Roster:**
- **Lucid Origin / Standard OSS**: 1 Credit
- **Gemini 2.5 Flash**: 1 Credit
- **Nano Banana Pro**: 4 Credits
- **Seedream 4.5 / Nano Banana Pro 2**: 5 Credits
- **Flux 2 Pro**: 4 Credits
- **Flux 2 Ultra**: 6 Credits
- **DALL-E 3 HD**: 8 Credits
- **Ideogram 3.0**: 9 Credits

**Google Models API Map (Internal to API string):**
- `lucid-origin` / `nano-banana-base` -> `gemini-2.5-flash-image-preview`
- `nano-banana-pro` -> `gemini-3-pro-image-preview`
- `nano-banana-2` -> `gemini-3.1-flash-image-preview`
- `gemini-2.5-flash` -> `gemini-2.5-flash`

## Authentication Notes
All API endpoints require a verified JWT token issued by Supabase Auth, stored securely via localStorage in the client. The user ID is explicitly extracted from the signed token, never from the request body, to prevent impersonation. Row Level Security (RLS) policies on Supabase depend directly on `auth.uid()`.
