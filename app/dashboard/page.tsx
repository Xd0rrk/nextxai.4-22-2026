'use client';

import { Sparkles, ArrowRight, Zap, Crown } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useUserData } from '@/lib/hooks/use-user-data';

const presets = [
  { id: 'studio-pro-1', name: 'Studio Pro', image: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=800&q=80', aspect: '3/4', pro: false },
  { id: 'marble-elegance', name: 'Marble Elegance', image: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=800&q=80', aspect: '4/5', pro: false },
  { id: 'studio-pro-2', name: 'Studio Pro', image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80', aspect: '2/3', pro: false },
  { id: 'sunset-golden', name: 'Sunset Golden', image: 'https://images.unsplash.com/photo-1590736969955-71cc94801759?auto=format&fit=crop&w=800&q=80', aspect: '3/5', pro: false },
  
  { id: 'outdoor-life-1', name: 'Outdoor Life', image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80', aspect: '4/5', pro: false },
  { id: 'gradient-pop', name: 'Gradient Pop', image: 'https://images.unsplash.com/photo-1628102491629-77858ab572cf?auto=format&fit=crop&w=800&q=80', aspect: '9/16', pro: false },
  { id: 'outdoor-life-2', name: 'Outdoor Life', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80', aspect: '1/1', pro: false },
  { id: 'ice-frost', name: 'Ice & Frost', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80', aspect: '3/4', pro: true },

  { id: 'minimalist-1', name: 'Minimalist', image: 'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=800&q=80', aspect: '4/5', pro: false },
  { id: 'vintage-film', name: 'Vintage Film', image: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=800&q=80', aspect: '1/1', pro: false },
  { id: 'minimalist-2', name: 'Minimalist', image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=800&q=80', aspect: '3/4', pro: false },
  { id: 'botanical-garden', name: 'Botanical Garden', image: 'https://images.unsplash.com/photo-1585806950266-9de0669ab36d?auto=format&fit=crop&w=800&q=80', aspect: '2/3', pro: true },
];

export default function DashboardOverview() {
  const { data: userData, isLoading } = useUserData();
  
  const credits = userData ? Math.max(0, (userData.credits_limit ?? 0) - (userData.credits_used ?? 0)) : 0;

  return (
    <div className="p-8 pb-20 relative">

      {/* Header Section (Desktop Only) */}
      <div className="hidden md:block mb-12">
        <div className="text-white/40 text-sm mb-4">Dashboard</div>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-4xl lg:text-5xl font-display font-medium tracking-tight mb-2">Choose Your Style</h1>
            <p className="text-white/60 text-lg">Pick a preset, upload your product, and generate — no prompts needed.</p>
          </div>
          
          <div className="flex items-center gap-3 px-5 py-2.5 bg-[#121212] border border-white/5 rounded-full shrink-0 shadow-lg">
            <Zap className={`w-4 h-4 ${isLoading ? 'animate-pulse text-white/50' : 'text-amber-400 fill-amber-400'}`} />
            <span className={`text-xl font-medium tracking-tight ${isLoading ? 'text-white/30' : ''}`}>
              {isLoading ? '...' : credits}
            </span>
            <span className="text-white/40 text-xs tracking-widest font-mono mt-1">CREDITS</span>
          </div>
        </div>
      </div>

      {/* Style Presets Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <Sparkles className="w-5 h-5 text-emerald-400" />
          <h2 className="text-xl font-medium">Style Presets</h2>
          <span className="px-2.5 py-0.5 bg-white/5 border border-white/10 rounded-full text-xs text-white/50">22</span>
        </div>
        <Link href="/dashboard/generate" className="flex items-center gap-1 text-emerald-400 text-sm font-medium hover:text-emerald-300 transition-colors">
          View All <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Masonry Grid */}
      <div className="columns-2 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5 2xl:columns-6 gap-4 sm:gap-6 space-y-4 sm:space-y-6">
        {presets.map((preset) => (
          <Link 
            key={preset.id}
            href={`/dashboard/generate?preset=${preset.name}`}
            className="group relative rounded-2xl overflow-hidden break-inside-avoid shadow-lg border border-white/10 bg-black cursor-pointer block"
            style={{ aspectRatio: preset.aspect }}
          >
            <Image 
              src={preset.image} 
              alt={preset.name} 
              fill 
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              unoptimized 
            />
            
            {/* Dark Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-80 group-hover:opacity-100 transition-opacity duration-300" />
            
            {/* Content overlay */}
            <div className="absolute inset-0 p-5 flex flex-col justify-between">
              <div className="flex justify-end">
                {preset.pro && (
                  <span className="px-2.5 py-1 bg-amber-500/20 text-amber-400 text-xs font-bold tracking-wider rounded-lg border border-amber-500/30 flex items-center gap-1.5 shadow-lg backdrop-blur-md">
                    <Crown className="w-3 h-3 border-amber-400" /> PRO
                  </span>
                )}
              </div>
              
              <h3 className="text-lg font-medium tracking-tight text-white/90 group-hover:text-white transition-colors translate-y-2 group-hover:translate-y-0 duration-300">
                {preset.name}
              </h3>
            </div>
          </Link>
        ))}
      </div>
      
    </div>
  );
}
