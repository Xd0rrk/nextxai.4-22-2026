import { NextRequest, NextResponse } from 'next/server';

/**
 * OAuth PKCE Callback Handler — Minimal passthrough.
 *
 * For a localStorage-based auth system (no cookies), we must NOT exchange
 * the code server-side. If we call exchangeCodeForSession() here, the session
 * token is created on the server and never reaches the browser's localStorage.
 *
 * Instead, we pass the `code` and `next` query params to a client-side page
 * (`/auth/confirm`) which uses the browser's Supabase JS client to do the
 * exchange. The browser client then stores the resulting session in localStorage
 * and the AuthProvider's onAuthStateChange fires correctly.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/dashboard';

  if (!code) {
    console.error('[auth/callback] No code param — broken or expired link.');
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  // Validate the redirect target to prevent open-redirect attacks.
  const resolvedNext = next.startsWith('/') ? next : '/dashboard';

  // Hand off to the client-side confirm page so the browser's Supabase client
  // can exchange the code and persist the session in localStorage.
  const confirmUrl = new URL(`${origin}/auth/confirm`);
  confirmUrl.searchParams.set('code', code);
  confirmUrl.searchParams.set('next', resolvedNext);

  return NextResponse.redirect(confirmUrl.toString());
}
