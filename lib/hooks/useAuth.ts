import { useContext } from 'react';
import { AuthContext, AuthContextType } from '@/components/AuthProvider';

/**
 * Hook to access the global Supabase auth context.
 *
 * Provides:
 * - `user` — the current Supabase user (null if unauthenticated)
 * - `session` — the full session with JWT
 * - `isLoading` — true while session is being hydrated from localStorage
 * - `error` — any initialization error
 * - `isOAuthUser` — true if the user signed in with Google (hides password reset)
 * - `signInWithGoogle()` — trigger Google OAuth
 * - `signInEmail(email, password)` — email/password sign-in
 * - `signUpEmail(email, password)` — email/password sign-up
 * - `signOut()` — sign out + redirect to /login
 *
 * Must be used inside an `<AuthProvider>`.
 */
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an <AuthProvider>.');
  }
  return context;
};
