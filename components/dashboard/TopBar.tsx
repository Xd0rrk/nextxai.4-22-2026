'use client';

import { Menu, Zap } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { useUserData } from '@/lib/hooks/use-user-data';

interface TopBarProps {
  onMenuClick: () => void;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const { user } = useAuth();
  const { data: subData, isLoading: creditsLoading } = useUserData();

  const creditsRemaining = subData
    ? Math.max(0, (subData.credits_limit ?? 0) - (subData.credits_used ?? 0))
    : null;

  return (
    <div className="md:hidden fixed top-0 left-0 right-0 h-16 z-30 bg-[#030303]/90 backdrop-blur-xl border-b border-white/10 px-4 flex items-center justify-between">
      
      {/* Left Menu & Logo */}
      <div className="flex items-center gap-3">
        <button 
          onClick={onMenuClick}
          className="p-2 -ml-2 text-white/60 hover:text-white transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>
        
        <Link href="/" className="flex items-center gap-2 no-underline">
          <div className="w-4 h-3 flex flex-col justify-between">
            <div className="w-full h-[2px] bg-emerald-400 rounded-full" />
            <div className="w-full h-[2px] bg-white rounded-full" />
            <div className="w-full h-[2px] bg-white rounded-full" />
          </div>
          <span className="font-mono text-xs tracking-[0.2em] text-white/90 uppercase">
            NXT
          </span>
        </Link>
      </div>

      {/* Right Actions (Live Credits & Profile) */}
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/billing"
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-full no-underline hover:bg-white/10 transition-colors"
        >
          <Zap className={`w-3.5 h-3.5 ${creditsLoading ? 'text-white/30' : 'text-amber-400 fill-amber-400'}`} />
          <span className={`text-sm font-medium ${creditsLoading ? 'text-white/30' : 'text-white'}`}>
            {creditsLoading ? '…' : (creditsRemaining ?? 0)}
          </span>
        </Link>
        <div className="h-8 w-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30 text-sm font-medium">
          {(user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'U').charAt(0).toUpperCase()}
        </div>
      </div>
    
    </div>
  );
}
