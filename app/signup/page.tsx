'use client';

import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { Chrome, ArrowRight, ShieldCheck, Zap } from 'lucide-react';

export default function SignupPage() {
  const isDev = process.env.NODE_ENV === 'development';

  return (
    <main className="min-h-screen bg-[#030303] text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-500/5 blur-[120px] rounded-full" />

      {/* Login Card */}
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
          <h1 className="text-3xl font-display font-medium tracking-tight">Create Account</h1>
          <p className="text-white/60 text-sm">Join NexTxAi and start generating product visuals.</p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-4">
          <button
            onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
            className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-white text-black font-medium rounded-xl hover:bg-zinc-100 transition-all group"
          >
            <Chrome className="w-5 h-5" />
            Sign up with Google
            <ArrowRight className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
          </button>

          {isDev && (
            <button
              onClick={() => signIn('skip', { callbackUrl: '/dashboard' })}
              className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-medium rounded-xl hover:bg-emerald-500/20 transition-all group"
            >
              <Zap className="w-4 h-4" />
              Skip (Dev only)
              <ArrowRight className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </button>
          )}

          <div className="pt-4 flex flex-col gap-3 text-[11px] text-white/40 uppercase tracking-widest font-mono">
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

        {/* Footer */}
        <div className="text-center pt-8 border-t border-white/5">
          <p className="text-white/40 text-xs">
            Already have an account?{' '}
            <Link href="/login" className="text-emerald-400 hover:text-emerald-300 transition-colors font-medium ml-1">
              Log in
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
