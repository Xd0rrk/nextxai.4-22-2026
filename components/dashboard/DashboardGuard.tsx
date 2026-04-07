'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';
import { Loader2 } from 'lucide-react';

/**
 * DashboardGuard
 *
 * Wraps all dashboard pages. Blocks rendering and redirects unauthenticated
 * users to /login. Shows a full-screen spinner while the session is loading
 * from localStorage to prevent flashing protected content.
 */
export function DashboardGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [user, isLoading, router]);

  // Still loading session from localStorage — show spinner
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#030303] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
          <p className="text-white/40 text-sm font-mono tracking-widest uppercase">Loading...</p>
        </div>
      </div>
    );
  }

  // Session loaded but no user — redirect in progress, show nothing
  if (!user) return null;

  // Authenticated — render children
  return <>{children}</>;
}
