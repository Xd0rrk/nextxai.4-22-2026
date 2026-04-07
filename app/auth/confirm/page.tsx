'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { supabase } from '@/lib/supabase';
import { Loader2 } from 'lucide-react';

export default function AuthConfirmPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#030303] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    }>
      <AuthConfirmContent />
    </Suspense>
  );
}

function AuthConfirmContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const next = searchParams.get('next') ?? '/dashboard';
    const resolvedNext = next.startsWith('/') ? next : '/dashboard';

    // The Supabase client has detectSessionInUrl: true, which automatically
    // detects the `?code=` query param in this URL and calls
    // exchangeCodeForSession() internally. We must NOT call it again manually
    // (doing so causes "PKCE code verifier not found" because the verifier is
    // consumed on the first use). Instead, we listen for the resulting SIGNED_IN
    // auth state change and redirect when it fires.

    // Case 1: detectSessionInUrl already completed before useEffect ran.
    // getSession() returns the session synchronously if already in storage.
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        router.replace(resolvedNext);
      }
    });

    // Case 2: detectSessionInUrl is still in progress — listen for SIGNED_IN.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_IN' && session) {
          router.replace(resolvedNext);
        }
      }
    );

    // Case 3: Timeout fallback — if auth doesn't complete in 12s, assume failure.
    const timeout = setTimeout(() => {
      router.replace('/login?error=auth_failed');
    }, 12000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, [searchParams, router]);

  return (
    <div className="min-h-screen bg-[#030303] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
        <p className="text-white/40 text-sm font-mono tracking-widest uppercase">
          Signing you in…
        </p>
      </div>
    </div>
  );
}
