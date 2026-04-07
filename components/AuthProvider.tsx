'use client';

import React, { createContext, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { authService } from '@/lib/auth/service';

// ─── Context Shape ────────────────────────────────────────────────────────────

export interface AuthContextType {
  /** The currently authenticated Supabase user, or null if unauthenticated. */
  user: User | null;
  /** The full Supabase session (includes JWT). Null if unauthenticated. */
  session: Session | null;
  /** True while the initial session is being loaded from localStorage. */
  isLoading: boolean;
  /** Any auth initialization error. */
  error: Error | null;
  /**
   * Whether the current user authenticated via Google OAuth.
   * OAuth users do NOT have a password — hide "forgot password" for them.
   */
  isOAuthUser: boolean;

  // ── Auth Actions ─────────────────────────────────────────────────────────
  signInWithGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

// ─── Context ─────────────────────────────────────────────────────────────────

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  /**
   * Determine if this user signed in via Google OAuth.
   * Supabase stores the identity provider in user.app_metadata.provider.
   * This is used to hide the "forgot password" flow for Google users,
   * who don't have a Supabase password to reset (Plan §10).
   */
  const isOAuthUser =
    user?.app_metadata?.provider === 'google' ||
    (user?.app_metadata?.providers ?? []).includes('google');

  useEffect(() => {
    /**
     * On mount: hydrate session from localStorage.
     * Supabase JS stores the session in localStorage automatically when
     * persistSession: true (which we configure in lib/supabase.ts).
     */
    const initializeAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;
        setSession(session);
        setUser(session?.user ?? null);
      } catch (err: any) {
        setError(err);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();

    /**
     * Subscribe to all auth state changes:
     * - SIGNED_IN: user logs in / OAuth callback lands
     * - SIGNED_OUT: signOut() called
     * - TOKEN_REFRESHED: automatic refresh succeeded
     * - PASSWORD_RECOVERY: came back from a reset-password email
     * - USER_UPDATED: password or metadata changed
     *
     * This also handles cross-tab sync automatically.
     */
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setIsLoading(false);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // ── Actions ─────────────────────────────────────────────────────────────────

  const signInWithGoogle = useCallback(async () => {
    await authService.signInWithGoogle();
    // No state update needed — the OAuth redirect handles it.
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    await authService.signInEmail(email, password);
    // onAuthStateChange will update user/session automatically.
  }, []);

  const signUpEmail = useCallback(async (email: string, password: string) => {
    await authService.signUpEmail(email, password);
    // Supabase returns a session only after email confirmation.
    // If email confirmations are ON, session will be null here — that's expected.
  }, []);

  const signOut = useCallback(async () => {
    await authService.signOut();
    // Clear state immediately for snappy UX
    setUser(null);
    setSession(null);
    // Redirect to login after logout
    router.replace('/login');
  }, [router]);

  // ── Context Value ────────────────────────────────────────────────────────────

  const value: AuthContextType = {
    user,
    session,
    isLoading,
    error,
    isOAuthUser,
    signInWithGoogle,
    signInEmail,
    signUpEmail,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
