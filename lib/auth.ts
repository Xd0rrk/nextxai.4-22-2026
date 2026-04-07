/**
 * lib/auth.ts — DEPRECATED
 *
 * This file previously contained the NextAuth configuration.
 * Authentication has been migrated to native Supabase Auth (localStorage-based)
 * as defined in AUTH_PLAN.md.
 *
 * All auth logic is now handled by:
 *   - lib/supabase.ts        — Supabase client (PKCE, localStorage session)
 *   - lib/auth/service.ts    — Auth actions (signIn, signUp, signOut, resetPassword)
 *   - components/AuthProvider.tsx — Global React context for user/session state
 *   - lib/hooks/useAuth.ts   — Hook to consume auth context in components
 *
 * The next-auth package is no longer used for authentication.
 * It may be removed from package.json when convenient.
 */

export {};
