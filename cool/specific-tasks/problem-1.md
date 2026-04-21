# Problem 1 — Gemini API Key Browser Exposure

## Task Description

The environment variable `NEXT_PUBLIC_GEMINI_API_KEY` is prefixed with `NEXT_PUBLIC_`, which causes Next.js to **embed the key value directly into the browser JavaScript bundle**. Any user who opens DevTools → Network → Sources can read the live Gemini API key and use it to make unlimited API calls at the platform's expense.

The key must be moved to a server-only variable (`GEMINI_API_KEY`) so it is never shipped to the client.

## Objective

- Rename `NEXT_PUBLIC_GEMINI_API_KEY` → `GEMINI_API_KEY` in all files
- Confirm the key is only accessed inside `/app/api/` server routes (never in `components/` or `lib/hooks/`)
- Verify the build does not expose the key in the client bundle

## Constraints

- All changes are file-level only (no infrastructure changes)
- Must not break the `app/api/generate/route.ts` generation pipeline
- Must not add any new dependencies
- The variable rename must be applied atomically across all files

## Agent Role

**Builder**

## Depends On

Nothing — this is independent.

## Input

Current state:
```
# .env.local (line 5)
NEXT_PUBLIC_GEMINI_API_KEY="AIzaSyDuWGPmbilIKPpIT0GVtGON9EMpvvcLDLE"

# app/api/generate/route.ts (line 262)
const genAI = new GoogleGenerativeAI(process.env.NEXT_PUBLIC_GEMINI_API_KEY!);
```

## Expected Output

Three file changes:

**1. `.env.local`** — rename the variable:
```env
# OLD:
NEXT_PUBLIC_GEMINI_API_KEY="AIzaSyDuWGPmbilIKPpIT0GVtGON9EMpvvcLDLE"

# NEW:
GEMINI_API_KEY="AIzaSyDuWGPmbilIKPpIT0GVtGON9EMpvvcLDLE"
```

**2. `app/api/generate/route.ts` line 262** — update the reference:
```typescript
// OLD:
const genAI = new GoogleGenerativeAI(process.env.NEXT_PUBLIC_GEMINI_API_KEY!);

// NEW:
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
```

**3. Grep verification** — confirm zero remaining `NEXT_PUBLIC_GEMINI` occurrences in the codebase.

## Notes for AI

- The `NEXT_PUBLIC_` prefix in Next.js is what causes the exposure — simply removing the prefix solves the problem
- After the rename, the variable is inaccessible on the client; attempting `process.env.GEMINI_API_KEY` in a client component returns `undefined` — this is the desired behavior
- If this key was ever deployed publicly, it must be rotated in Google Cloud Console after the code change

## Solution

<!-- Builder Agent: Fill this section -->
