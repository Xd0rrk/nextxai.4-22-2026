# Problem 8 — R2 Image Domain + Dead Dependency Cleanup

## Task Description

Three separate cleanup tasks grouped together because they are all low-risk, high-impact maintenance items with no interdependencies:

**8A — R2 Domain Missing from `next.config.ts`**

Cloudflare R2 serves generated images at `https://pub-f85f305701ab442f82f6c6ebc1c4d3e5.r2.dev/`. This domain is not in `next.config.ts`'s `images.remotePatterns`, so `next/image` cannot optimize images from R2. All gallery and result images currently use `unoptimized` as a workaround, which skips CDN caching, format conversion (WebP/AVIF), and automatic resizing.

**8B — Duplicate Animation Libraries**

Both `framer-motion` and `motion` are installed in `package.json`. They are the same library — `motion` is the new standalone package name for Framer Motion. Having both doubles the client-side animation bundle unnecessarily (~120KB).

**8C — Orphaned `next-auth` Dependency and Route**

`next-auth` is installed but the project uses Supabase Auth for all authentication. The directory `app/api/auth/[...nextauth]/` exists but is empty. This is dead code that misleads developers and adds ~40KB to the server bundle.

## Objective

- Add R2 public domain to `next.config.ts` image patterns
- Remove `framer-motion` from `package.json` (keep `motion`)
- Remove `next-auth` from `package.json`
- Delete `app/api/auth/[...nextauth]/` directory (empty — safe to delete)
- Run `npm install` to update lock file

## Constraints

- Do not change any component that uses Framer Motion animations — `motion` (the new package) exports the same API, so no import changes are needed
- Do not alter any auth logic — `next-auth` is imported nowhere in the active codebase
- The R2 domain in `next.config.ts` must match `NEXT_PUBLIC_R2_PUBLIC_DOMAIN` exactly

## Agent Role

**Optimizer**

## Depends On

Nothing — independent. Run last (after all other problems are resolved).

## Input

**Current `next.config.ts` images block (lines 12–27):**
```typescript
images: {
  remotePatterns: [
    {
      protocol: 'https',
      hostname: 'picsum.photos',
      port: '',
      pathname: '/**',
    },
    {
      protocol: 'https',
      hostname: 'images.unsplash.com',
      port: '',
      pathname: '/**',
    },
  ],
},
```

**Current `package.json` relevant entries:**
```json
"dependencies": {
  "framer-motion": "^12.38.0",   ← duplicate of motion
  "motion": "^12.23.24",         ← keep this one
  "next-auth": "^4.24.13",       ← unused
  ...
}
```

**R2 public domain from `.env.local` (line 47):**
```
NEXT_PUBLIC_R2_PUBLIC_DOMAIN="https://pub-f85f305701ab442f82f6c6ebc1c4d3e5.r2.dev"
```

## Expected Output

**8A — Updated `next.config.ts` images block:**

```typescript
images: {
  remotePatterns: [
    {
      protocol: 'https',
      hostname: 'picsum.photos',
      port: '',
      pathname: '/**',
    },
    {
      protocol: 'https',
      hostname: 'images.unsplash.com',
      port: '',
      pathname: '/**',
    },
    {
      // Cloudflare R2 — generated image CDN
      protocol: 'https',
      hostname: 'pub-f85f305701ab442f82f6c6ebc1c4d3e5.r2.dev',
      port: '',
      pathname: '/**',
    },
  ],
},
```

**8B+8C — Terminal commands to run:**

```bash
# Remove dead dependencies
npm uninstall framer-motion next-auth

# Install to update lock file
npm install

# Verify motion is still installed
npm list motion
```

**8C — Directory to delete:**
```
app/api/auth/[...nextauth]/   ← entire directory (currently empty)
```

**Verification after changes:**

```bash
# Confirm no remaining next-auth imports
grep -r "next-auth" app/ components/ lib/ --include="*.ts" --include="*.tsx"
# Expected: 0 results

# Confirm no remaining framer-motion imports (all should use 'motion')
grep -r "from 'framer-motion'" app/ components/ lib/ --include="*.ts" --include="*.tsx"
# Expected: 0 results
```

## Notes for AI

- The `motion` package and `framer-motion` share the same import API — any existing `import { motion } from 'framer-motion'` should be changed to `import { motion } from 'motion/react'` but only if such imports exist. Run the grep first to check.
- After removing the R2 `unoptimized` workaround from gallery/result components (optional follow-up), images will load ~30-50% faster due to Next.js format conversion and CDN caching.
- The `tsconfig.tsbuildinfo` (1.3MB cache file) can be deleted and will regenerate on next build.

## Solution

<!-- Optimizer Agent: Fill this section -->
