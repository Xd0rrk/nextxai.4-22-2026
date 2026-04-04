'use client';

import { Download, MoreHorizontal, Trash2, Maximize2, Zap, Heart, Share2 } from 'lucide-react';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import Link from 'next/link';

// Detailed mock data with varying aspect ratios to demonstrate "Masonry Waterfall"
const mockImages = [
  { id: 1, url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80', prompt: 'Minimalist watch on marble', date: 'Today', aspect: 0.8 },
  { id: 2, url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80', prompt: 'Premium headphones floating', date: 'Yesterday', aspect: 1.2 },
  { id: 3, url: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=800&q=80', prompt: 'Luxury cosmetic bottle', date: 'Yesterday', aspect: 1.5 },
  { id: 4, url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80', prompt: 'Sport shoe dynamic lighting', date: 'Oct 24', aspect: 0.7 },
  { id: 5, url: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=800&q=80', prompt: 'Modern chair studio shot', date: 'Oct 20', aspect: 1.4 },
  { id: 6, url: 'https://images.unsplash.com/photo-1539109132382-381bb3f1cff6?auto=format&fit=crop&w=800&q=80', prompt: 'Fashion model portrait', date: 'Oct 20', aspect: 0.65 },
  { id: 7, url: 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?auto=format&fit=crop&w=800&q=80', prompt: 'Running shoes flat lay', date: 'Oct 19', aspect: 1.1 },
  { id: 8, url: 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=800&q=80', prompt: 'Sneakers neon design', date: 'Oct 18', aspect: 0.9 },
  { id: 9, url: 'https://images.unsplash.com/photo-1481349518771-20055b2a7b24?auto=format&fit=crop&w=800&q=80', prompt: 'Yellow sneaker minimal', date: 'Oct 17', aspect: 1.35 },
  { id: 10, url: 'https://images.unsplash.com/photo-1560343090-f0409e92791a?auto=format&fit=crop&w=800&q=80', prompt: 'Product photography setup', date: 'Oct 16', aspect: 0.75 },
  { id: 11, url: 'https://images.unsplash.com/photo-1549488344-1f9b8d2bd1f3?auto=format&fit=crop&w=800&q=80', prompt: 'Abstract textures 4k', date: 'Oct 15', aspect: 1.6 },
  { id: 12, url: 'https://images.unsplash.com/photo-1511556532299-8f662fc26c06?auto=format&fit=crop&w=800&q=80', prompt: 'Futuristic controller', date: 'Oct 14', aspect: 0.85 },
];

export default function GalleryPage() {
  const { data: session } = useSession();

  return (
    <div className="flex flex-col min-h-full">
      {/* 2. Page Headers (Desktop Only) - REMOVED AS REQUESTED */}


      {/* Main Content & Grid */}
      <div className="px-4 md:px-8 pb-32">
        <div className="max-w-[2400px] mx-auto">
          
          {/* Controls / Filter Bar */}
          <div className="flex items-center justify-between mb-8 pt-4 md:pt-0 pb-6 border-b border-white/5">
             <div className="flex items-center gap-6 lg:gap-10">
                <button className="text-sm font-medium text-emerald-400 border-b-2 border-emerald-400 pb-1.5 transition-all">All Generations</button>
                <button className="text-sm font-medium text-white/30 hover:text-white transition-colors pb-1.5">Style Presets</button>
                <button className="text-sm font-medium text-white/30 hover:text-white transition-colors pb-1.5">Favorites</button>
             </div>
             
             <div className="flex items-center gap-4">
               <div className="hidden sm:flex items-center gap-2 text-white/30 text-[10px] uppercase tracking-widest font-bold">
                 Sort by:
               </div>
               <select className="bg-white/5 border border-white/10 text-white text-xs font-medium rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/40 transition-all cursor-pointer">
                 <option value="recent">Most Recent</option>
                 <option value="oldest">Oldest First</option>
                 <option value="alpha">Alphabetical</option>
               </select>
             </div>
          </div>

          {/* 3. Image Grid (Masonry Waterfall) */}
          <div className="masonry-grid gap-4">
            {mockImages.map((image) => (
              <div 
                key={image.id} 
                className="break-inside-avoid mb-4 group relative bg-[#0a0a0a] rounded-2xl overflow-hidden border border-white/[0.08] hover:border-emerald-500/30 transition-all duration-500"
                style={{ aspectRatio: `1 / ${image.aspect}` }}
              >
                <Image
                  src={image.url}
                  alt={image.prompt}
                  fill
                  className="w-full object-cover transition-transform duration-1000 group-hover:scale-[1.04]"
                  unoptimized
                />
                
                {/* Hover Overlay - Smooth Micro-animations */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-500 flex flex-col justify-between p-5">
                  <div className="flex justify-end gap-2.5 transform -translate-y-2 group-hover:translate-y-0 transition-transform duration-500 delay-75">
                    <button className="p-2.5 bg-black/40 hover:bg-black/60 backdrop-blur-xl border border-white/10 rounded-xl text-white/80 hover:text-white transition-all shadow-xl">
                      <Maximize2 className="w-4 h-4" />
                    </button>
                    <button className="p-2.5 bg-black/40 hover:bg-black/60 backdrop-blur-xl border border-white/10 rounded-xl text-white/80 hover:text-white transition-all shadow-xl">
                      <Share2 className="w-4 h-4" />
                    </button>
                    <button className="p-2.5 bg-black/40 hover:bg-black/60 backdrop-blur-xl border border-white/10 rounded-xl text-white/80 hover:text-white transition-all shadow-xl">
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <div className="space-y-4 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500 delay-100">
                    <div className="space-y-1.5">
                      <p className="text-sm font-medium text-white/95 line-clamp-2 leading-relaxed tracking-tight">{image.prompt}</p>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] text-white/40 uppercase tracking-[0.1em] font-bold">{image.date}</span>
                        <div className="w-1 h-1 bg-white/20 rounded-full" />
                        <span className="text-[10px] text-emerald-400/80 font-bold uppercase tracking-[0.1em]">HD Generation</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2.5 pt-1">
                      <button className="flex-1 flex items-center justify-center gap-2 py-3 bg-white hover:bg-emerald-400 text-black text-[11px] font-black rounded-xl transition-all duration-300 uppercase tracking-wide group/btn">
                        <Download className="w-3.5 h-3.5 group-hover/btn:scale-110 transition-transform" />
                        Save Asset
                      </button>
                      <button className="p-3 bg-white/10 hover:bg-red-500/20 text-white/80 hover:text-red-400 backdrop-blur-xl rounded-xl transition-all border border-white/10 hover:border-red-500/30" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
        </div>
      </div>
      
    </div>
  );
}


