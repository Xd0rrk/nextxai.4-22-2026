# Problem 6 — Generate Page Credit Cost Preview Always Shows 1

## Task Description

The generation UI (`app/dashboard/generate/page.tsx`) displays a "Credit Cost" number to the user before they generate. This preview is meant to help users understand how many credits a generation will consume.

However, the `calcCreditCost()` function on the frontend (lines 50–53) is hardcoded to always return `1`:

```typescript
function calcCreditCost(preset: typeof PRESETS[0], _resolution: string): number {
  // Server selects gemini-2.5-flash for all presets currently — 1 credit floor
  return MODEL_COST_TABLE['gemini-2.5-flash'] ?? 1;
}
```

The comment is accurate for the *current* server state (all presets route to Gemini = 1 credit). However:

1. The UI already has a `MODEL_COST_TABLE` defined (lines 33–46) with real cost values
2. The generate page has a `PRESET_CATEGORIES` mapping in the route that maps presets to quality levels
3. The `isHighCost` flag (line 104) is designed to show a warning for costs ≥ 4 — it can never trigger if cost is always 1
4. As models are activated in Problem 7, this function will return wrong values unless updated now

## Objective

- Update `calcCreditCost()` to return accurate cost based on preset category and resolution
- Mirror the server-side `selectModel()` logic from `app/api/generate/route.ts`
- Make the `isHighCost` warning meaningful
- Ensure the cost display updates reactively when preset or resolution changes

## Constraints

- Change only `app/dashboard/generate/page.tsx`
- Do not add new API calls — calculation must be client-side using existing data
- Must exactly mirror the server-side `selectModel()` logic (otherwise frontend shows wrong cost and user is surprised at deduction)
- Resolution options are: `'1024x1024'` (standard), `'2048x2048'` (hd), `'4096x4096'` (ultra)

## Agent Role

**Builder**

## Depends On

Nothing — independent. (But aligns with Problem 7 when models are activated.)

## Input

**Server-side `selectModel()` from `app/api/generate/route.ts` (lines 50–63):**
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

**Preset → category mapping (from `app/api/generate/route.ts` lines 27–44):**
```typescript
const PRESET_CATEGORIES: Record<string, string> = {
  'Studio Pro': 'standard',   'Marble Elegance': 'standard',
  'Sunset Golden': 'enhanced', 'Outdoor Life': 'enhanced',
  'Gradient Pop': 'enhanced',  'Ice & Frost': 'advanced',
  'Minimalist': 'standard',    'Vintage Film': 'enhanced',
  'Botanical Garden': 'advanced', 'Luxury Editorial': 'premium',
  'Urban Street': 'enhanced',  'Neon City': 'advanced',
  'Clean White': 'standard',   'Natural Light': 'standard',
  'Dark Drama': 'advanced',    'Holographic': 'premium',
};
```

**CLIENT-SIDE `MODEL_COST_TABLE` (already in `app/dashboard/generate/page.tsx` lines 33–46):**
```typescript
const MODEL_COST_TABLE: Record<string, number> = {
  'gemini-2.5-flash': 1,
  'nano-banana-pro': 4,
  'nano-banana-pro-2': 5,
  'seedream-4.5': 5,
  'flux-2-pro': 4,
  'flux-2-ultra': 6,
  'dall-e-3-hd': 8,
  'ideogram-3.0': 9,
  'sdxl-upscaler': 3,
};
```

## Expected Output

**Replace `calcCreditCost()` (lines 50–53) and the `PRESET_CATEGORIES` map needs to be added to the client as well:**

```typescript
// ─── Client-side preset category map (mirrors server selectModel logic) ────────
const PRESET_CATEGORIES: Record<string, string> = {
  'Studio Pro': 'standard',   'Marble Elegance': 'standard',
  'Sunset Golden': 'enhanced', 'Outdoor Life': 'enhanced',
  'Gradient Pop': 'enhanced',  'Ice & Frost': 'advanced',
  'Minimalist': 'standard',    'Vintage Film': 'enhanced',
  'Botanical Garden': 'advanced', 'Luxury Editorial': 'premium',
  'Clean White': 'standard',   'Dark Drama': 'advanced',
};

// Mirrors server-side selectModel() → returns model ID based on preset + resolution
function selectModelId(presetName: string, resolution: string): string {
  const category = PRESET_CATEGORIES[presetName] ?? 'standard';
  const qualityLevel = resolution === '4096x4096' ? 'ultra'
    : resolution === '2048x2048' ? 'hd'
    : 'standard';

  // Currently all map to gemini-2.5-flash = 1 credit
  // When Problem 7 activates external models, update these returns
  if (category === 'premium' || qualityLevel === 'ultra') return 'gemini-2.5-flash';
  if (category === 'advanced' || qualityLevel === 'hd') return 'gemini-2.5-flash';
  return 'gemini-2.5-flash';
}

function calcCreditCost(preset: typeof PRESETS[0], resolution: string): number {
  const modelId = selectModelId(preset.name, resolution);
  return MODEL_COST_TABLE[modelId] ?? 1;
}
```

When Problem 7 activates real models, only `selectModelId()` needs updating — `calcCreditCost()` stays the same.

## Notes for AI

- The current output is still 1 credit because all server-side routing returns `gemini-2.5-flash`. But the architecture is now correct and ready for Problem 7.
- The `isHighCost` flag (`creditCost >= 4`) will automatically become useful once Problem 7 routes premium presets to Flux/DALL-E.
- The `selectedResolution` state variable already exists in the component — pass it to `calcCreditCost`.

## Solution

<!-- Builder Agent: Fill this section -->
