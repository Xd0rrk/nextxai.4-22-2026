# Problem 4 — Broken `/dashboard/presets` Route (404)

## Task Description

The landing page hero section (`app/page.tsx`, line 53) contains a "View Presets" CTA button that links to `/dashboard/presets`:

```tsx
<Link href="/dashboard/presets" ...>
  View Presets
</Link>
```

This route **does not exist** anywhere in the `app/` directory. Any visitor who clicks this button — a key conversion point in the marketing funnel — is sent to a Next.js 404 page.

The fix requires creating `app/dashboard/presets/page.tsx` as a browseable preset gallery that:
- Shows all available style presets in a masonry grid
- Allows clicking a preset to go directly to the generate page with that preset pre-selected
- Works for both authenticated and unauthenticated users (unauthenticated users should be shown the presets but prompted to sign up on click)

## Objective

- Create `app/dashboard/presets/page.tsx` with a complete preset browser
- Resolve the 404 for unauthenticated and authenticated users
- Wire "Select" actions to `/?preset={name}` (public) or `/dashboard/generate?preset={name}` (authenticated)
- Match the visual style of the existing dashboard (`#030303` background, emerald accent, dark card style)

## Constraints

- New file only — do not modify existing files
- Must not require authentication to view (presets are a marketing asset)
- Must reuse the existing preset data (same 12 presets defined in `app/dashboard/generate/page.tsx`)
- Must use `next/image` with `unoptimized` for Unsplash images (already the pattern elsewhere)
- No new dependencies

## Agent Role

**Builder**

## Depends On

Nothing — independent.

## Input

**Existing preset data to reuse** (from `app/dashboard/generate/page.tsx` lines 15–28):

```typescript
const PRESETS = [
  { id: 'studio-pro',        name: 'Studio Pro',        category: 'standard', thumb: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=400&q=80' },
  { id: 'marble-elegance',   name: 'Marble Elegance',   category: 'standard', thumb: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=400&q=80' },
  { id: 'sunset-golden',     name: 'Sunset Golden',     category: 'enhanced', thumb: 'https://images.unsplash.com/photo-1590736969955-71cc94801759?auto=format&fit=crop&w=400&q=80' },
  { id: 'outdoor-life',      name: 'Outdoor Life',      category: 'enhanced', thumb: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80' },
  { id: 'gradient-pop',      name: 'Gradient Pop',      category: 'enhanced', thumb: 'https://images.unsplash.com/photo-1628102491629-77858ab572cf?auto=format&fit=crop&w=400&q=80' },
  { id: 'ice-frost',         name: 'Ice & Frost',        category: 'advanced', thumb: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&q=80' },
  { id: 'minimalist',        name: 'Minimalist',        category: 'standard', thumb: 'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=400&q=80' },
  { id: 'vintage-film',      name: 'Vintage Film',      category: 'enhanced', thumb: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=400&q=80' },
  { id: 'botanical-garden',  name: 'Botanical Garden',  category: 'advanced', thumb: 'https://images.unsplash.com/photo-1585806950266-9de0669ab36d?auto=format&fit=crop&w=400&q=80' },
  { id: 'luxury-editorial',  name: 'Luxury Editorial',  category: 'premium',  thumb: 'https://images.unsplash.com/photo-1511556532299-8f662fc26c06?auto=format&fit=crop&w=400&q=80' },
  { id: 'clean-white',       name: 'Clean White',       category: 'standard', thumb: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=400&q=80' },
  { id: 'dark-drama',        name: 'Dark Drama',        category: 'advanced', thumb: 'https://images.unsplash.com/photo-1549488344-1f9b8d2bd1f3?auto=format&fit=crop&w=400&q=80' },
];
```

**Category badge colors:**
- `standard` → gray (`bg-white/10 text-white/50`)
- `enhanced` → blue (`bg-blue-500/20 text-blue-400`)
- `advanced` → purple (`bg-purple-500/20 text-purple-400`)
- `premium` → amber (`bg-amber-500/20 text-amber-400`)

## Expected Output

A complete `app/dashboard/presets/page.tsx` file that:

1. Renders a full-page preset browser (Navbar + Footer for public access or Dashboard layout for authenticated)
2. Shows all 12 presets in a responsive grid (3 cols mobile → 4 → 6 desktop)
3. Each card has: thumbnail, name, category badge, "Use This Preset →" button
4. "Use This Preset" → links to `/dashboard/generate?preset={preset.name}`
5. Page title: "Style Presets — NexTxAi"
6. Filter row with category tabs: All / Standard / Enhanced / Advanced / Premium

## Notes for AI

- This page sits inside `/dashboard/presets` which is under the dashboard layout — authenticated users only. The dashboard layout already handles the auth redirect to `/login`. This is acceptable for the CTA button on the landing page — unauthenticated users clicking "View Presets" will be shown the login page, which has a "Sign Up" link. This is standard behavior.
- The existing `DashboardGuard` component is NOT used — the dashboard layout provides auth protection automatically.
- Use `'use client'` only if you need `useState` for the category filter. If filtering is purely static, it can be a server component.

## Solution

<!-- Builder Agent: Fill this section -->
