import { supabase } from '@/lib/supabase';

/**
 * authFetch — authenticated fetch wrapper.
 *
 * Every call to a protected API route MUST go through this helper.
 * It reads the current Supabase session from localStorage and attaches
 * the JWT as a `Authorization: Bearer <token>` header, which the server-side
 * `getAuthUser()` function in `lib/supabase-admin.ts` expects.
 *
 * Usage:
 *   const res = await authFetch('/api/user/subscription');
 *   const res = await authFetch('/api/generate', { method: 'POST', body: JSON.stringify({ ... }) });
 */
export async function authFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const token = session?.access_token;

  return fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      // Allow callers to override/extend headers
      ...(options.headers ?? {}),
    },
  });
}