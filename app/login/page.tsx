'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Chrome, ArrowRight, ShieldCheck, Zap, Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { authService } from '@/lib/auth/service';
import { supabase } from '@/lib/supabase';

type AuthView = 'options' | 'email';

const ERROR_MESSAGES: Record<string, string> = {
  missing_code: 'Authentication failed. Please try again.',
  auth_failed: 'Invalid login credentials.',
  server_error: 'Something went wrong. Please try again.',
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#030303]" />}>
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [view, setView] = useState<AuthView>('options');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Redirect if already authenticated
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) router.replace('/dashboard');
    });
  }, [router]);

  // Surface errors from the callback route
  useEffect(() => {
    const urlError = searchParams.get('error');
    if (urlError && ERROR_MESSAGES[urlError]) {
      setError(ERROR_MESSAGES[urlError]);
    }
  }, [searchParams]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsLoading(true);
    try {
      await authService.signInWithGoogle();
      // Redirect happens via OAuth — no further action needed here.
    } catch (err: any) {
      setError('Failed to initiate Google sign-in. Please try again.');
      setIsLoading(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password.trim()) {
      setError('Please provide both email and password.');
      return;
    }

    setIsLoading(true);
    try {
      await authService.signInEmail(email.trim(), password);
      router.replace('/dashboard');
    } catch (err: any) {
      // Generic error — do not expose whether email or password was wrong.
      setError('Invalid login credentials. Please check your email and password.');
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
          <h1 className="text-3xl font-display font-medium tracking-tight">Welcome Back</h1>
          <p className="text-white/60 text-sm">
            {view === 'email' ? 'Sign in with your email and password.' : 'Sign in to NexTxAi.'}
          </p>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="flex items-start gap-3 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* View: Options (Google + Email toggle) */}
        {view === 'options' && (
          <div className="space-y-3">
            <button
              id="google-signin-btn"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-white text-black font-medium rounded-xl hover:bg-zinc-100 transition-all group disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Chrome className="w-5 h-5" />
              {isLoading ? 'Redirecting...' : 'Sign in with Google'}
              <ArrowRight className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </button>

            <div className="flex items-center gap-3 text-white/20 text-xs uppercase tracking-widest font-mono">
              <div className="flex-1 h-px bg-white/10" />
              or
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <button
              id="email-signin-toggle"
              onClick={() => setView('email')}
              className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-white/5 border border-white/10 text-white/80 font-medium rounded-xl hover:bg-white/10 hover:border-white/20 transition-all group"
            >
              <Mail className="w-4 h-4" />
              Sign in with Email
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

        {/* View: Email + Password Form */}
        {view === 'email' && (
          <form onSubmit={handleEmailSignIn} className="space-y-4" noValidate>
            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="text-xs text-white/50 uppercase tracking-widest font-mono">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-white/25 focus:outline-none focus:border-emerald-500/50 focus:bg-white/8 transition-all text-sm"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs text-white/50 uppercase tracking-widest font-mono">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-emerald-400/70 hover:text-emerald-400 transition-colors font-medium"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-12 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-white/25 focus:outline-none focus:border-emerald-500/50 focus:bg-white/8 transition-all text-sm"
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
            </div>

            <button
              id="email-submit-btn"
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-emerald-500 text-black font-semibold rounded-xl hover:bg-emerald-400 transition-all disabled:opacity-60 disabled:cursor-not-allowed mt-2"
            >
              {isLoading ? 'Signing in...' : 'Sign In'}
              {!isLoading && <ArrowRight className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => { setView('options'); setError(null); }}
              className="w-full text-sm text-white/40 hover:text-white/70 transition-colors pt-1"
            >
              ← Back to options
            </button>
          </form>
        )}

        {/* Footer */}
        <div className="text-center pt-6 border-t border-white/5">
          <p className="text-white/40 text-xs">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="text-emerald-400 hover:text-emerald-300 transition-colors font-medium ml-1">
              Sign up
            </Link>
          </p>
        </div>
      </div>

      <footer className="absolute bottom-8 text-[11px] text-white/20 uppercase tracking-[0.2em] font-mono z-10">
        © 2026 NexTxAi — Advanced AI Product Visualization
      </footer>
    </main>
  );
}
