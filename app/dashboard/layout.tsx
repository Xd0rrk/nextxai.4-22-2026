'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/dashboard/Sidebar';
import { TopBar } from '@/components/dashboard/TopBar';
import { useAuth } from '@/lib/hooks/useAuth';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  /**
   * Client-side route protection (Plan §6).
   *
   * Because the session is stored in localStorage (not server-side cookies),
   * middleware cannot guard these routes. We use a useEffect guard instead.
   *
   * We wait until isLoading is false before deciding — this prevents
   * flashing the login redirect during the ~50ms localStorage hydration.
   */
  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [isLoading, user, router]);

  // While loading or if there's no user (redirect pending), render a minimal
  // loading skeleton to avoid any flash of dashboard content.
  if (isLoading || !user) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#030303]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
          <p className="text-white/30 text-xs uppercase tracking-widest font-mono">
            Verifying session…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#030303]">

      {/* Mobile Top Bar */}
      <TopBar onMenuClick={() => setIsMobileOpen(true)} />

      {/* Mobile Sidebar Overlay */}
      {isMobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/80 backdrop-blur-sm transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <div
        className={`fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out md:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Sidebar
          collapsed={isCollapsed}
          onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
          onMobileClose={() => setIsMobileOpen(false)}
        />
      </div>

      {/* Main Content Area */}
      <div
        className={`flex flex-1 flex-col h-full pt-16 md:pt-0 transition-all duration-300 ease-in-out ${
          isCollapsed ? 'md:pl-[68px]' : 'md:pl-[240px]'
        }`}
      >
        <main className="flex-1 overflow-y-auto w-full relative">
          {children}
        </main>
      </div>

    </div>
  );
}
