'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Chrome, ArrowRight, ShieldCheck, Zap, Mail, Lock, Eye, EyeOff,
  AlertCircle, CheckCircle2, Check, X,
} from 'lucide-react';
import { authService } from '@/lib/auth/service';
import { supabase } from '@/lib/supabase';

type AuthView = 'options' | 'email' | 'verify';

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

export default function SignupPage() {
  const router = useRouter();
  const [view, setView] = useState<AuthView>('options');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [passwordFocused, setPasswordFocused] = useState(false);

  // Redirect if already authenticated
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) router.replace('/dashboard');
    });
  }, [router]);

  const handleGoogleSignUp = async () => {
    setError(null);
    setIsLoading(true);
    try {
      await authService.signInWithGoogle();
    } catch (err: any) {
      setError('Failed to initiate Google sign-up. Please try again.');
      setIsLoading(false);
    }
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError('Please provide a valid email address.');
      return;
    }

    if (!isStrongPassword(password)) {
      setError('Password does not meet the requirements below.');
      return;
    }

    setIsLoading(true);
    try {
      await authService.signUpEmail(email.trim(), password);
      // Show the email verification notice
      setView('verify');
    } catch (err: any) {
      // Generic error — avoid leaking account existence
      setError('Could not create account. Please check your details and try again.');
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
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2 no-underline group mb-4">
            <div className="w-5 h-4 flex flex-col justify-between opacity-90 group-hover:opacity-100 transition-opacity">
              <div className="w-full h-[2px] bg-emerald-400 rounded-full" />
              <div className="w-full h-[2px] bg-white rounded-full" />
              <div className="w-full h-[2px] bg-white rounded-full" />
            </div>
            <span className="font-mono text-sm tracking-[0.2em] text-white/90 uppercase group-hover:text-white transition-colors">
              NEXTXAI
            </span>
          </Link>

          {view === 'verify' ? (
            <>
              <div className="flex justify-center mb-2">
                <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7 text-emerald-400" />
                </div>
              </div>
              <h1 className="text-3xl font-display font-medium tracking-tight">Check Your Email</h1>
              <p className="text-white/60 text-sm">
                We sent a confirmation link to{' '}
                <span className="text-emerald-400 font-medium">{email}</span>.
                <br />Click it to activate your account.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-3xl font-display font-medium tracking-tight">Create Account</h1>
              <p className="text-white/60 text-sm">
                {view === 'email' ? 'Set up your email and password.' : 'Join NexTxAi and start generating product visuals.'}
              </p>
            </>
          )}
        </div>

        {/* Error Banner */}
        {error && (
          <div className="flex items-start gap-3 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* View: Email Verification Sent */}
        {view === 'verify' && (
          <div className="space-y-4">
            <div className="p-4 bg-emerald-500/5 border border-emerald-500/15 rounded-xl text-sm text-white/60 space-y-2">
              <p>Didn&apos;t receive an email?</p>
              <ul className="list-disc list-inside space-y-1 text-white/40">
                <li>Check your spam or junk folder</li>
                <li>Make sure the email address is correct</li>
              </ul>
            </div>
            <Link
              href="/login"
              className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-emerald-500 text-black font-semibold rounded-xl hover:bg-emerald-400 transition-all text-sm"
            >
              Go to Sign In
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* View: Options */}
        {view === 'options' && (
          <div className="space-y-3">
            <button
              id="google-signup-btn"
              onClick={handleGoogleSignUp}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-white text-black font-medium rounded-xl hover:bg-zinc-100 transition-all group disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Chrome className="w-5 h-5" />
              {isLoading ? 'Redirecting...' : 'Sign up with Google'}
              <ArrowRight className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </button>

            <div className="flex items-center gap-3 text-white/20 text-xs uppercase tracking-widest font-mono">
              <div className="flex-1 h-px bg-white/10" />
              or
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <button
              id="email-signup-toggle"
              onClick={() => setView('email')}
              className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-white/5 border border-white/10 text-white/80 font-medium rounded-xl hover:bg-white/10 hover:border-white/20 transition-all group"
            >
              <Mail className="w-4 h-4" />
              Sign up with Email
              <ArrowRight className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </button>

            <div className="pt-2 flex flex-col gap-3 text-[11px] text-white/40 uppercase tracking-widest font-mono">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3 h-3 text-emerald-500" />
                Secure Authentication
              </div>
              <div className="flex items-center gap-2">
                <Zap className="w-3 h-3 text-emerald-500" />
                Instant Dashboard Access
              </div>
            </div>
          </div>
        )}

        {/* View: Email / Password Form */}
        {view === 'email' && (
          <form onSubmit={handleEmailSignUp} className="space-y-4" noValidate>
            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="signup-email" className="text-xs text-white/50 uppercase tracking-widest font-mono">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-white/25 focus:outline-none focus:border-emerald-500/50 transition-all text-sm"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label htmlFor="signup-password" className="text-xs text-white/50 uppercase tracking-widest font-mono">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  id="signup-password"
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

              {/* Password rules — shown when focused or if there's a value */}
              {(passwordFocused || password.length > 0) && (
                <div className="mt-2 p-3 bg-white/3 border border-white/8 rounded-lg space-y-1.5">
                  {PASSWORD_RULES.map((rule) => {
                    const passed = rule.test(password);
                    return (
                      <div key={rule.label} className={`flex items-center gap-2 text-xs transition-colors ${passed ? 'text-emerald-400' : 'text-white/35'}`}>
                        {passed
                          ? <Check className="w-3 h-3 flex-shrink-0" />
                          : <X className="w-3 h-3 flex-shrink-0" />}
                        {rule.label}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              id="email-signup-submit"
              type="submit"
              disabled={isLoading || !isStrongPassword(password)}
              className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-emerald-500 text-black font-semibold rounded-xl hover:bg-emerald-400 transition-all disabled:opacity-60 disabled:cursor-not-allowed mt-2"
            >
              {isLoading ? 'Creating account...' : 'Create Account'}
              {!isLoading && <ArrowRight className="w-4 h-4" />}
            </button>

            <p className="text-center text-[11px] text-white/30 font-mono">
              You&apos;ll receive a confirmation email to verify your address.
            </p>

            <button
              type="button"
              onClick={() => { setView('options'); setError(null); }}
              className="w-full text-sm text-white/40 hover:text-white/70 transition-colors"
            >
              ← Back to options
            </button>
          </form>
        )}

        {/* Footer */}
        {view !== 'verify' && (
          <div className="text-center pt-6 border-t border-white/5">
            <p className="text-white/40 text-xs">
              Already have an account?{' '}
              <Link href="/login" className="text-emerald-400 hover:text-emerald-300 transition-colors font-medium ml-1">
                Log in
              </Link>
            </p>
          </div>
        )}
      </div>

      <footer className="absolute bottom-8 text-[11px] text-white/20 uppercase tracking-[0.2em] font-mono z-10">
        © 2026 NexTxAi — Advanced AI Product Visualization
      </footer>
    </main>
  );
}
