'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2, ArrowRight, Check, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { authService } from '@/lib/auth/service';

interface PasswordRule {
  label: string;
  test: (p: string) => boolean;
}

const PASSWORD_RULES: PasswordRule[] = [
  { label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { label: 'One uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { label: 'One lowercase letter', test: (p) => /[a-z]/.test(p) },
  { label: 'One number', test: (p) => /[0-9]/.test(p) },
  { label: 'One special character', test: (p) => /[^a-zA-Z0-9]/.test(p) },
];

function isStrongPassword(password: string): boolean {
  return PASSWORD_RULES.every((r) => r.test(password));
}

type PageState = 'loading' | 'ready' | 'expired' | 'success' | 'error';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [pageState, setPageState] = useState<PageState>('loading');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [passwordFocused, setPasswordFocused] = useState(false);

  useEffect(() => {
    /**
     * Supabase sends the user back with a session embedded in the URL hash
     * (e.g. #access_token=...&type=recovery). The client detects this automatically
     * via detectSessionInUrl: true. We listen for the PASSWORD_RECOVERY event.
     */
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        // Token is valid and session is established — show the form.
        setPageState('ready');
      } else if (event === 'SIGNED_IN' && session) {
        // Already has a session (edge case: user navigated here while logged in)
        setPageState('ready');
      }
    });

    // Also check if there's an error in the URL hash (expired/invalid link)
    const hash = window.location.hash;
    if (hash.includes('error=')) {
      setPageState('expired');
    }

    // Safety timeout: if no auth event fires in 3 seconds, the link is likely invalid.
    const timeout = setTimeout(() => {
      setPageState((current) => {
        if (current === 'loading') return 'expired';
        return current;
      });
    }, 3000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isStrongPassword(password)) {
      setError('Password does not meet the requirements below.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      await authService.updatePassword(password);
      setPageState('success');
      // Auto-redirect after 3 seconds
      setTimeout(() => router.replace('/dashboard'), 3000);
    } catch (err: any) {
      // Generic error — avoid leaking system state
      setError('Something went wrong. Your reset link may have expired. Please request a new one.');
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#030303] text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-500/5 blur-[120px] rounded-full pointer-events-none" />

      {/* Card */}
      <div className="w-full max-w-md bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl relative z-10 space-y-8">

        {/* Logo */}
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 no-underline group mb-6">
            <div className="w-5 h-4 flex flex-col justify-between opacity-90 group-hover:opacity-100 transition-opacity">
              <div className="w-full h-[2px] bg-emerald-400 rounded-full" />
              <div className="w-full h-[2px] bg-white rounded-full" />
              <div className="w-full h-[2px] bg-white rounded-full" />
            </div>
            <span className="font-mono text-sm tracking-[0.2em] text-white/90 uppercase group-hover:text-white transition-colors">
              NEXTXAI
            </span>
          </Link>
        </div>

        {/* State: Loading */}
        {pageState === 'loading' && (
          <div className="text-center space-y-4 py-4">
            <div className="w-10 h-10 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin mx-auto" />
            <p className="text-white/50 text-sm">Verifying reset link…</p>
          </div>
        )}

        {/* State: Expired / Invalid */}
        {pageState === 'expired' && (
          <div className="text-center space-y-6">
            <div className="flex justify-center">
              <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                <AlertCircle className="w-7 h-7 text-red-400" />
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-display font-medium mb-2">Link Expired</h1>
              <p className="text-white/55 text-sm">
                This password reset link is invalid or has expired.
                Reset links are only valid for a limited time.
              </p>
            </div>
            <Link
              href="/forgot-password"
              className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-500 text-black font-semibold rounded-xl hover:bg-emerald-400 transition-all text-sm"
            >
              Request a New Link
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* State: Success */}
        {pageState === 'success' && (
          <div className="text-center space-y-6">
            <div className="flex justify-center">
              <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7 text-emerald-400" />
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-display font-medium mb-2">Password Updated</h1>
              <p className="text-white/55 text-sm">
                Your password has been updated successfully.
                Redirecting you to the dashboard…
              </p>
            </div>
            <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full animate-[grow_3s_linear_forwards]" style={{ width: '0%', animation: 'grow 3s linear forwards' }} />
            </div>
          </div>
        )}

        {/* State: Ready — Show the form */}
        {pageState === 'ready' && (
          <>
            <div className="text-center -mt-4">
              <h1 className="text-3xl font-display font-medium tracking-tight">Set New Password</h1>
              <p className="text-white/60 text-sm mt-2">Choose a strong password for your account.</p>
            </div>

            {error && (
              <div className="flex items-start gap-3 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {/* New Password */}
              <div className="space-y-1.5">
                <label htmlFor="new-password" className="text-xs text-white/50 uppercase tracking-widest font-mono">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <input
                    id="new-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                    placeholder="Create a strong password"
                    className="w-full pl-10 pr-12 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-white/25 focus:outline-none focus:border-emerald-500/50 transition-all text-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Password Rules */}
                {(passwordFocused || password.length > 0) && (
                  <div className="mt-2 p-3 bg-white/3 border border-white/8 rounded-lg space-y-1.5">
                    {PASSWORD_RULES.map((rule) => {
                      const passed = rule.test(password);
                      return (
                        <div key={rule.label} className={`flex items-center gap-2 text-xs transition-colors ${passed ? 'text-emerald-400' : 'text-white/35'}`}>
                          {passed ? <Check className="w-3 h-3 flex-shrink-0" /> : <X className="w-3 h-3 flex-shrink-0" />}
                          {rule.label}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label htmlFor="confirm-password" className="text-xs text-white/50 uppercase tracking-widest font-mono">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your password"
                    className="w-full pl-10 pr-12 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-white/25 focus:outline-none focus:border-emerald-500/50 transition-all text-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((p) => !p)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {confirmPassword.length > 0 && (
                  <p className={`text-xs mt-1 ${password === confirmPassword ? 'text-emerald-400' : 'text-red-400'}`}>
                    {password === confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                  </p>
                )}
              </div>

              <button
                id="reset-password-submit"
                type="submit"
                disabled={isLoading || !isStrongPassword(password) || password !== confirmPassword}
                className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-emerald-500 text-black font-semibold rounded-xl hover:bg-emerald-400 transition-all disabled:opacity-60 disabled:cursor-not-allowed mt-2"
              >
                {isLoading ? 'Updating Password...' : 'Update Password'}
                {!isLoading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          </>
        )}
      </div>

      <footer className="absolute bottom-8 text-[11px] text-white/20 uppercase tracking-[0.2em] font-mono z-10">
        © 2026 NexTxAi — Advanced AI Product Visualization
      </footer>
    </main>
  );
}
