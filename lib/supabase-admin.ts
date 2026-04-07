import { createClient } from '@supabase/supabase-js';
import { NextRequest } from 'next/server';

/**
 * Server-side Supabase admin client.
 * Uses the service_role key — bypasses RLS.
 * ONLY use this in server-side API routes, never expose to the client.
 */
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

/**
 * Extract and verify the Supabase JWT from the request Authorization header.
 * Returns the authenticated user or null if unauthenticated/invalid.
 *
 * The client (AuthProvider) attaches the JWT from localStorage to every
 * API call via the Authorization: Bearer <token> header.
 *
 * Usage in API routes:
 *   const user = await getAuthUser(request);
 *   if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
 */
export async function getAuthUser(request: NextRequest | Request) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;

  const token = authHeader.split(' ')[1];
  if (!token) return null;

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !user) return null;

  return user;
}
