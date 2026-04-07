'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import { Mail, ArrowRight, ArrowLeft, AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { authService } from '@/lib/auth/service';

const DEBOUNCE_MS = 30_000; // 30 seconds between repeat submissions

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSubmitRef = useRef<number>(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const now = Date.now();
    if (now - lastSubmitRef.current < DEBOUNCE_MS) {
      setError('Please wait a moment before requesting another reset email.');
      return;
    }

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setIsLoading(true);
    lastSubmitRef.current = now;

    try {
      await authService.resetPassword(email.trim());
    } catch {
      // Intentionally swallow errors to prevent email enumeration.
      // We show the same success state regardless of outcome.
    } finally {
      // Always show the "check your email" state.
      // This prevents attackers from knowing if an account exists.
      setSubmitted(true);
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

          {submitted ? (
            <>
              <div className="flex justify-center mb-2">
                <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7 text-emerald-400" />
                </div>
              </div>
              <h1 className="text-3xl font-display font-medium tracking-tight">Check Your Email</h1>
              <p className="text-white/60 text-sm">
                If an account exists for{' '}
                <span className="text-emerald-400 font-medium">{email}</span>,
                you&apos;ll receive a password reset link shortly.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-3xl font-display font-medium tracking-tight">Reset Password</h1>
              <p className="text-white/60 text-sm">
                Enter your email and we&apos;ll send you a reset link.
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

        {/* Form or Post-Submit State */}
        {submitted ? (
          <div className="space-y-4">
            <div className="p-4 bg-emerald-500/5 border border-emerald-500/15 rounded-xl text-sm text-white/60 space-y-2">
              <p>Didn&apos;t receive the email?</p>
              <ul className="list-disc list-inside space-y-1 text-white/40">
                <li>Check your spam or junk folder</li>
                <li>Make sure you entered the correct address</li>
                <li>Reset links expire after 60 minutes</li>
              </ul>
            </div>
            <button
              onClick={() => { setSubmitted(false); setEmail(''); setError(null); }}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-white/5 border border-white/10 text-white/70 font-medium rounded-xl hover:bg-white/10 transition-all text-sm"
            >
              Try a different email
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="reset-email" className="text-xs text-white/50 uppercase tracking-widest font-mono">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  id="reset-email"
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

            <button
              id="reset-submit-btn"
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-emerald-500 text-black font-semibold rounded-xl hover:bg-emerald-400 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Sending...' : 'Send Reset Link'}
              {!isLoading && <ArrowRight className="w-4 h-4" />}
            </button>

            <div className="pt-1 flex items-center gap-2 text-[11px] text-white/30 uppercase tracking-widest font-mono">
              <ShieldCheck className="w-3 h-3 text-emerald-500/60" />
              Rate-limited to prevent email abuse
            </div>
          </form>
        )}

        {/* Back to Login */}
        <div className="text-center pt-6 border-t border-white/5">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-white/40 hover:text-white/70 transition-colors text-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sign In
          </Link>
        </div>
      </div>

      <footer className="absolute bottom-8 text-[11px] text-white/20 uppercase tracking-[0.2em] font-mono z-10">
        © 2026 NexTxAi — Advanced AI Product Visualization
      </footer>
    </main>
  );
}
