# Problem 7 — Multi-Model Routing (Premium Models Not Active)

## Task Description

The platform's pricing page and billing UI promise users access to premium AI models:
- **Pro plan** — "All Models incl. Flux & DALL-E"
- **Agency/Ultimate** — "All Premium Models incl. Ideogram 3.0"

However, the `selectModel()` function in `app/api/generate/route.ts` returns `gemini-2.5-flash` for **every single input** — premium and standard alike. The `PREMIUM_MODELS` block-list check on free users (lines 139–150) references model IDs like `flux-2-pro` and `ideogram-3.0` that can never actually be returned by `selectModel()`.

The external API keys in `.env.local` are empty strings:
```
NANOBANANA_API_KEY=""
LUCID_API_KEY=""
IDEOGRAM_API_KEY=""
SEEDREAM_API_KEY=""
FLUX_API_KEY=""
```

This is a **false advertising risk** — users paying for premium models receive Gemini output.

## Objective

1. Update `selectModel()` to return the correct model ID per preset category and resolution
2. Implement conditional routing: if an external API key is configured, use it; otherwise fall back to Gemini
3. Add API call handlers for Flux (via fal.ai), DALL-E (via OpenAI), and Ideogram (via Ideogram API)
4. Ensure the fallback to Gemini is transparent (logged, not silent) when keys are missing
5. Guard premium model access based on user plan (already implemented but previously unreachable)

## Constraints

- All changes in `app/api/generate/route.ts` only
- Graceful degradation: if an API key is missing, fall back to Gemini and log a warning
- Must not change credit deduction logic — `calculateGenerationCost()` already handles model billing
- Each external model call must produce a `Buffer` output compatible with the existing R2 upload flow
- Stateless: no persistent connections between requests

## Agent Role

**Builder + Planner**

## Depends On

- **Problem 6 should be resolved first** — so the frontend cost preview stays accurate when model routing changes

## Input

**Current `selectModel()` (returns Gemini for everything):**
```typescript
function selectModel(presetName: string, qualityLevel: string): { id: string; name: string; version: string } {
  const category = PRESET_CATEGORIES[presetName] ?? 'standard';
  if (category === 'premium' || qualityLevel === 'ultra') {
    return { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash (Premium)', version: 'v2.5-flash' };
  }
  if (category === 'advanced' || qualityLevel === 'hd') {
    return { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', version: 'v2.5-flash' };
  }
  return { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', version: 'v2.5-flash' };
}
```

**Intended model tier routing (from pricing design):**
| Category | Resolution | Intended Model          | Credit Cost |
|----------|------------|-------------------------|:-----------:|
| standard | standard   | `gemini-2.5-flash`      | 1           |
| enhanced | standard   | `gemini-2.5-flash`      | 1           |
| advanced | standard   | `gemini-2.5-flash`      | 1           |
| advanced | hd         | `nano-banana-pro`       | 4           |
| premium  | any        | `flux-2-pro`            | 4           |
| *        | ultra (4K) | `flux-2-ultra`          | 6           |
| ultimate | ultra      | `ideogram-3.0`          | 9           |

## Expected Output

**1. Updated `selectModel()` with graceful fallback:**

```typescript
type ModelInfo = { id: string; name: string; version: string };

const FALLBACK_MODEL: ModelInfo = {
  id: 'gemini-2.5-flash',
  name: 'Gemini 2.5 Flash',
  version: 'v2.5-flash',
};

function selectModel(presetName: string, qualityLevel: string, userPlan: string): ModelInfo {
  const category = PRESET_CATEGORIES[presetName] ?? 'standard';
  const hasFlux = !!process.env.FLUX_API_KEY;
  const hasIdeogram = !!process.env.IDEOGRAM_API_KEY;
  const hasNanoBanana = !!process.env.NANOBANANA_API_KEY;

  // Ultra 4K — highest tier
  if (qualityLevel === 'ultra') {
    if (hasFlux) return { id: 'flux-2-ultra', name: 'Flux 2 Ultra', version: 'v2-ultra' };
    console.warn('[selectModel] FLUX_API_KEY not set — falling back to Gemini for ultra quality');
    return FALLBACK_MODEL;
  }

  // Premium presets
  if (category === 'premium') {
    if (hasIdeogram && (userPlan === 'ultimate' || userPlan === 'agency')) {
      return { id: 'ideogram-3.0', name: 'Ideogram 3.0', version: 'v3' };
    }
    if (hasFlux) return { id: 'flux-2-pro', name: 'Flux 2 Pro', version: 'v2-pro' };
    console.warn('[selectModel] No premium model key set — falling back to Gemini for premium preset');
    return FALLBACK_MODEL;
  }

  // Advanced presets at HD
  if (category === 'advanced' && qualityLevel === 'hd') {
    if (hasNanoBanana) return { id: 'nano-banana-pro', name: 'Nano Banana Pro', version: 'v1' };
    console.warn('[selectModel] NANOBANANA_API_KEY not set — falling back to Gemini for advanced HD');
    return FALLBACK_MODEL;
  }

  // All other cases — Gemini baseline
  return FALLBACK_MODEL;
}
```

**2. Route AI execution by model ID (insert into the AI Generation block):**

```typescript
// Dispatch to correct AI provider based on model ID
if (model.id.startsWith('gemini')) {
  // Existing Gemini logic (unchanged)
  outputBuffer = await callGemini(model.id, aiPrompt, imageData);
} else if (model.id.startsWith('flux')) {
  outputBuffer = await callFalAI(model.id, aiPrompt, imageBase64);
} else if (model.id === 'ideogram-3.0') {
  outputBuffer = await callIdeogram(aiPrompt, imageBase64);
} else if (model.id.startsWith('nano-banana')) {
  outputBuffer = await callNanoBanana(model.id, aiPrompt, imageBase64);
} else {
  throw new Error(`Unknown model: ${model.id}`);
}
```

**3. Stub handler functions (to be implemented when API keys are obtained):**

```typescript
async function callFalAI(modelId: string, prompt: string, imageBase64: string): Promise<Buffer> {
  // TODO: implement fal.ai API call when FLUX_API_KEY is set
  throw new Error('Flux API not yet configured. Set FLUX_API_KEY in .env.local.');
}

async function callIdeogram(prompt: string, imageBase64: string): Promise<Buffer> {
  // TODO: implement Ideogram API call when IDEOGRAM_API_KEY is set
  throw new Error('Ideogram API not yet configured. Set IDEOGRAM_API_KEY in .env.local.');
}

async function callNanoBanana(modelId: string, prompt: string, imageBase64: string): Promise<Buffer> {
  // TODO: implement Nano Banana API call when NANOBANANA_API_KEY is set
  throw new Error('Nano Banana API not yet configured. Set NANOBANANA_API_KEY in .env.local.');
}
```

## Notes for AI

- The stubs ensure the system fails clearly (with a refund, via the existing catch block) rather than silently giving Gemini output labeled as Flux
- Once API keys are obtained, replace the `throw` in each stub with the real API call
- The `callGemini()` refactor extracts the existing inline Gemini block into a named function for clarity
- `userPlan` is now passed to `selectModel()` — update the call site on line 102: `const model = selectModel(preset, qualityLevel, userPlan);`

## Solution

<!-- Builder + Planner Agent: Fill this section -->
