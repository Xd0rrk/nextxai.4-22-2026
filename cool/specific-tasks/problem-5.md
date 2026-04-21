# Problem 5 — Free User Credit Balance Shows 0

## Task Description

In `app/dashboard/generate/page.tsx`, the credit balance display logic has a conditional that effectively hides credit data from free-tier users:

```typescript
// Line 99–102
const isPaidUser = userData?.plan !== 'free' && userData?.plan !== undefined;
const creditsRemaining = isPaidUser 
  ? Math.max(0, (userData?.credits_limit ?? 0) - (userData?.credits_used ?? 0))
  : 0;  // ← Free users always get 0 here
```

Free users **do have a credit balance** — they get 2 daily credits (enforced server-side by the `sync_user_credits` RPC), but the UI shows `0` and hides the credit bar entirely. This means:

1. Free users don't see that they have credits available today
2. Free users may think the "insufficient credits" error is permanent when it's actually a daily reset
3. This creates unnecessary friction and reduces conversion for users who don't know they get 2 free generations per day

## Objective

- Show free users their actual remaining daily credits (not hardcoded `0`)
- Display a "resets daily" label instead of the paid billing period date
- Show a visual indicator of their daily usage (e.g., "1 of 2 used today")
- Keep the credit bar visible for free users with appropriate styling

## Constraints

- Change only `app/dashboard/generate/page.tsx`
- The credit data source is `useUserData()` which calls `/api/user/subscription` — this already returns `credits_used` and `credits_limit` for free users
- For free users, `credits_limit` will be `2` and `credits_used` will be 0–2
- Do not add new API calls — all data is already available from `userData`

## Agent Role

**Builder**

## Depends On

Nothing — independent.

## Input

Current logic in `app/dashboard/generate/page.tsx`:

```typescript
// Line 99
const isPaidUser = userData?.plan !== 'free' && userData?.plan !== undefined;

// Line 100-102
const creditsRemaining = isPaidUser 
  ? Math.max(0, (userData?.credits_limit ?? 0) - (userData?.credits_used ?? 0))
  : 0;

// Line 103
const creditCost = selectedPreset ? calcCreditCost(selectedPreset, selectedResolution) : 0;

// Line 104
const isHighCost = creditCost >= 4;
```

And the credit display block (lines 403–421) that is gated behind `{isPaidUser && (...)}`.

## Expected Output

**Updated logic block (replaces lines 99–104):**

```typescript
const isPaidUser = userData?.plan !== 'free' && userData?.plan !== undefined;
const isFreeUser = userData?.plan === 'free' || !userData?.plan;

// Show credits for ALL users — free users have 2 daily credits
const creditsRemaining = Math.max(
  0,
  (userData?.credits_limit ?? 0) - (userData?.credits_used ?? 0)
);
const creditCost = selectedPreset ? calcCreditCost(selectedPreset, selectedResolution) : 0;
const isHighCost = creditCost >= 4;
```

**Updated credit display block (replaces the `{isPaidUser && (...)}` section):**

```tsx
{/* Credit Balance — shown for all users */}
<div className="mb-5">
  <div className="flex justify-between text-xs mb-1.5">
    <span className="text-white/40">
      {isFreeUser ? 'Daily Credits' : 'Credits Remaining'}
    </span>
    <span className={creditsRemaining < creditCost ? 'text-red-400' : 'text-white/70'}>
      {creditsRemaining} / {userData?.credits_limit ?? (isFreeUser ? 2 : 0)}
      {isFreeUser && (
        <span className="ml-1 text-white/30">· resets daily</span>
      )}
    </span>
  </div>
  <div className="h-1.5 bg-black/50 rounded-full overflow-hidden">
    <div
      className="h-full bg-emerald-500 rounded-full transition-all"
      style={{
        width: (userData?.credits_limit ?? 0) > 0
          ? `${Math.min(100, (creditsRemaining / (userData?.credits_limit ?? 1)) * 100)}%`
          : '0%',
      }}
    />
  </div>
  {isFreeUser && (
    <p className="text-[10px] text-white/30 mt-1">
      Free tier: 2 generations per day. <a href="/pricing" className="text-emerald-400 hover:underline">Upgrade for more →</a>
    </p>
  )}
</div>
```

## Notes for AI

- The API endpoint `/api/user/subscription` already returns `credits_used` and `credits_limit` for free users (lines 51–57 of `app/api/user/subscription/route.ts` provision the free record with `credits_limit: 2`)
- The daily reset is handled server-side by `sync_user_credits` RPC — the frontend just needs to display what the API returns
- The credit bar uses `creditsRemaining / credits_limit` as the percentage, so a user who used 1 of 2 credits sees a 50% full bar
- The `isPaidUser` variable must be kept for other conditionals (e.g., HD/Ultra resolution lock gate on line 342)

## Solution

<!-- Builder Agent: Fill this section -->
