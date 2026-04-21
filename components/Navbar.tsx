'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, LogOut, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';

const navLinks = [
  { href: '/pricing', label: 'Pricing' },
  { href: '#about', label: 'About' },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { user, isLoading, signOut } = useAuth();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#030303]/80 backdrop-blur-md border-b border-white/5">
      <div className="max-w-7xl mx-auto px-[clamp(1rem,3vw,2rem)] py-[clamp(0.75rem,1.5vw,1.25rem)] flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 no-underline group">
          <div className="w-5 h-4 flex flex-col justify-between opacity-90 group-hover:opacity-100 transition-opacity">
            <div className="w-full h-[2px] bg-emerald-400 rounded-full" />
            <div className="w-full h-[2px] bg-white rounded-full" />
            <div className="w-full h-[2px] bg-white rounded-full" />
          </div>
          <span className="font-mono text-sm tracking-[0.2em] text-white/90 uppercase group-hover:text-white transition-colors">
            NEXTXAI
          </span>
        </Link>

        {/* Center Nav */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`text-sm transition-colors no-underline ${pathname === href
                ? 'text-emerald-400'
                : 'text-white/60 hover:text-white'
                }`}
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-3">
          {!isLoading && user ? (
            <div className="flex items-center gap-4">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/10 text-emerald-400 rounded-full text-sm border border-emerald-500/20 hover:bg-emerald-500/20 transition-all no-underline"
              >
                <Sparkles className="w-4 h-4" />
                Dashboard
              </Link>
              <button
                onClick={() => signOut()}
                className="text-white/60 hover:text-white transition-colors"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm text-white/60 hover:text-white transition-colors no-underline"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 px-4 py-2 bg-white text-black rounded-full text-sm font-medium hover:bg-emerald-100 transition-all no-underline"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          className="md:hidden text-white/70 hover:text-white transition-colors"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {open && (
        <div className="md:hidden bg-[#030303] border-t border-white/5 px-6 py-4 flex flex-col gap-4">
          {navLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="text-white/70 hover:text-white text-sm no-underline"
            >
              {label}
            </Link>
          ))}
          <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
            {!isLoading && user ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setOpen(false)}
                  className="text-center px-4 py-2 bg-emerald-500/10 text-emerald-400 rounded-full text-sm border border-emerald-500/20 no-underline"
                >
                  Dashboard
                </Link>
                <button
                  onClick={() => { signOut(); setOpen(false); }}
                  className="text-center px-4 py-2 bg-white/5 text-white/80 rounded-full text-sm font-medium no-underline"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setOpen(false)} className="text-center px-4 py-2 bg-white/5 text-white/80 rounded-full text-sm no-underline">
                  Log in
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setOpen(false)}
                  className="text-center px-4 py-2 bg-white text-black rounded-full text-sm font-medium no-underline"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
