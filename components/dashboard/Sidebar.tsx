'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Images,
  Settings,
  CreditCard,
  LogOut,
  Zap,
  Layers,
} from 'lucide-react';
import { useUserData } from '@/lib/hooks/use-user-data';
import { useAuth } from '@/lib/hooks/useAuth';

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onMobileClose?: () => void;
}

const navigation = [
  { name: 'Overview', href: '/dashboard',         icon: LayoutDashboard, exact: true  },
  { name: 'Presets',  href: '/dashboard/presets', icon: Layers,          exact: false },
  { name: 'Gallery',  href: '/dashboard/gallery', icon: Images,          exact: false },
  { name: 'Settings', href: '/dashboard/settings', icon: Settings,        exact: false },
  { name: 'Billing',  href: '/dashboard/billing',  icon: CreditCard,      exact: false },
];

export function Sidebar({ collapsed = false, onToggleCollapse, onMobileClose }: SidebarProps) {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { data: userData } = useUserData();

  return (
    <div className={`flex h-full flex-col bg-[#030303]/95 backdrop-blur-xl border-r border-white/10 transition-all duration-300 ${collapsed ? 'w-[68px]' : 'w-[240px]'}`}>
      {/* Brand */}
      <div className={`flex h-16 shrink-0 items-center border-b border-white/5 relative ${collapsed ? 'justify-center' : 'px-6 justify-between'}`}>
        <Link href="/" className="flex items-center gap-2 no-underline group">
          <div className="w-5 h-4 flex flex-col justify-between opacity-90 group-hover:opacity-100 transition-opacity">
            <div className="w-full h-[2px] bg-emerald-400 rounded-full" />
            <div className="w-full h-[2px] bg-white rounded-full" />
            <div className="w-full h-[2px] bg-white rounded-full" />
          </div>
          {!collapsed && (
            <span className="font-mono text-sm tracking-[0.2em] text-white/90 uppercase group-hover:text-white transition-colors">
              NEXTXAI
            </span>
          )}
        </Link>
        
        {/* Mobile Close Button */}
        <button onClick={onMobileClose} className="md:hidden absolute right-4 p-2 text-white/60 hover:text-white">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>

      {/* Navigation */}
      <div className={`flex flex-1 flex-col overflow-y-auto py-6 space-y-1 ${collapsed ? 'px-3' : 'px-4'}`}>
        {navigation.map((item) => {
          const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onMobileClose} // Close mobile menu when navigating
              title={collapsed ? item.name : undefined}
              className={`group flex items-center rounded-lg py-2.5 text-sm font-medium transition-all ${
                collapsed ? 'justify-center px-0' : 'gap-3 px-3'
              } ${
                isActive
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'text-white/60 hover:bg-white/5 hover:text-white'
              }`}
            >
              <item.icon
                className={`h-5 w-5 shrink-0 ${
                  isActive ? 'text-emerald-400' : 'text-white/40 group-hover:text-white/80'
                }`}
                aria-hidden="true"
              />
              {!collapsed && <span>{item.name}</span>}
            </Link>
          );
        })}
      </div>

      {/* Desktop Collapse Toggle */}
      <div className="hidden md:flex px-4 pb-2">
        <button 
          onClick={onToggleCollapse}
          className={`w-full flex items-center p-2 rounded-lg text-white/40 hover:bg-white/5 hover:text-white transition-colors ${collapsed ? 'justify-center' : 'gap-3'}`}
        >
          <svg className={`w-5 h-5 shrink-0 transition-transform ${collapsed ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" /></svg>
          {!collapsed && <span className="text-sm font-medium">Collapse</span>}
        </button>
      </div>

      {/* Credits Display */}
      {!collapsed && (
        <div className="px-4 py-4 mt-auto border-t border-white/5 relative">
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 relative overflow-hidden">
            <div className="absolute top-0 right-[-10%] w-[50%] h-[50%] bg-emerald-500/10 blur-[30px] rounded-full" />
            
            <div className="flex items-center gap-2 mb-2">
              <Zap className="h-4 w-4 text-emerald-400 fill-emerald-400/20" />
              <h3 className="text-sm font-medium text-white/90">Credits</h3>
            </div>
            <div className="flex items-end gap-1 mb-3">
              <span className="text-2xl font-display font-medium text-white">
                {userData ? Math.max(0, (userData.credits_limit ?? 0) - (userData.credits_used ?? 0)) : '—'}
              </span>
              <span className="text-xs text-white/40 mb-1">/ {userData?.credits_limit ?? 0}</span>
            </div>
            <Link
              href="/dashboard/billing"
              className="block text-center text-xs w-full py-2 bg-white/10 hover:bg-white/15 text-white/90 rounded-lg transition-colors"
            >
              Upgrade Plan
            </Link>
          </div>
        </div>
      )}

      {/* User Profile & Sign Out */}
      <div className={`p-4 flex items-center ${collapsed ? 'justify-center border-t border-white/5 flex-col gap-4' : 'justify-between border-t border-white/5'}`}>
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="h-8 w-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30 text-sm font-medium">
            {(user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'U').charAt(0).toUpperCase()}
          </div>
          {!collapsed && (
            <div className="truncate text-sm text-white/80 font-medium">
              {user?.user_metadata?.full_name || user?.email || 'User'}
            </div>
          )}
        </div>
        <button
          onClick={() => signOut()}
          className={`text-white/40 hover:text-red-400 transition-colors ${collapsed ? 'p-1' : 'p-2'}`}
          title="Sign out"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
