import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Singleton Supabase client.
 * - Session is persisted automatically in browser localStorage.
 * - PKCE flow is the default for OAuth in @supabase/supabase-js v2.
 * - onAuthStateChange handles cross-tab sync and token refresh natively.
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // localStorage is the default storage adapter for browser environments.
    // Explicitly set for clarity and to satisfy the AUTH_PLAN.md requirement.
    persistSession: true,
    // Automatically refresh the JWT before it expires.
    autoRefreshToken: true,
    // Detect session from URL hash on page load (required for PKCE callback & magic links).
    detectSessionInUrl: true,
    // Use PKCE flow for OAuth — prevents authorization code interception.
    flowType: 'pkce',
  },
});
