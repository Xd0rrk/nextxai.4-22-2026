'use client';

import { motion } from 'motion/react';
import { Palette, Wand2, Zap, Droplet, Moon, ArrowRight } from 'lucide-react';
import { useState } from 'react';

const presets = [
  {
    id: 'cyber',
    name: 'Neon Cyberpunk',
    desc: 'High-contrast neon lighting with deep shadows and vibrant accents.',
    color: 'from-pink-500/40 to-pink-500/0',
    borderColor: 'group-hover:border-pink-500/50',
    glowColor: 'group-hover:shadow-[0_0_40px_rgba(236,72,153,0.4)]',
    iconColor: 'text-pink-400',
    icon: Zap,
    image: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'minimal',
    name: 'Pure Minimalist',
    desc: 'Soft, diffused studio lighting with neutral tones and clean backgrounds.',
    color: 'from-white/40 to-white/0',
    borderColor: 'group-hover:border-white/50',
    glowColor: 'group-hover:shadow-[0_0_40px_rgba(255,255,255,0.3)]',
    iconColor: 'text-white',
    icon: Wand2,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'nature',
    name: 'Organic Earth',
    desc: 'Natural sunlight simulation with rich, earthy color palettes.',
    color: 'from-emerald-500/40 to-emerald-500/0',
    borderColor: 'group-hover:border-emerald-500/50',
    glowColor: 'group-hover:shadow-[0_0_40px_rgba(16,185,129,0.4)]',
    iconColor: 'text-emerald-400',
    icon: Droplet,
    image: 'https://images.unsplash.com/photo-1596462502278-27bf85033e5a?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'luxury',
    name: 'Dark Luxury',
    desc: 'Dramatic directional light with gold accents and deep blacks.',
    color: 'from-amber-400/40 to-amber-400/0',
    borderColor: 'group-hover:border-amber-400/50',
    glowColor: 'group-hover:shadow-[0_0_40px_rgba(251,191,36,0.4)]',
    iconColor: 'text-amber-400',
    icon: Moon,
    image: 'https://images.unsplash.com/photo-1587836374828-cb438786100f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
  }
];

export function PresetsShowcase() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <section className="py-[clamp(4rem,10vw,10rem)] relative z-10 bg-[#030303] overflow-hidden border-t border-white/5">
      {/* Dynamic Background Glow based on hover */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden transition-colors duration-1000">
        <div 
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[clamp(30rem,60vw,60rem)] h-[clamp(30rem,60vw,60rem)] rounded-full blur-[180px] opacity-20 transition-all duration-1000"
          style={{
            backgroundColor: hoveredIndex !== null 
              ? (hoveredIndex === 0 ? '#ec4899' : hoveredIndex === 1 ? '#ffffff' : hoveredIndex === 2 ? '#10b981' : '#fbbf24')
              : 'transparent',
            transform: hoveredIndex !== null ? 'translate(-50%, -50%) scale(1.1)' : 'translate(-50%, -50%) scale(1)'
          }}
        />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay" />
      </div>

      <div className="max-w-7xl mx-auto px-[clamp(1rem,3vw,1.5rem)] relative z-10">
        <div className="mb-[clamp(4rem,10vw,8rem)] text-center max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="inline-flex items-center gap-[clamp(0.25rem,0.5vw,0.5rem)] px-[clamp(0.75rem,1.5vw,1.25rem)] py-[clamp(0.25rem,0.5vw,0.5rem)] rounded-full bg-white/5 border border-white/10 text-zinc-300 text-[clamp(0.6rem,1vw,0.875rem)] mb-[clamp(1.5rem,3vw,2.5rem)] shadow-[0_0_20px_rgba(255,255,255,0.05)] backdrop-blur-md"
          >
            <Palette className="w-[clamp(0.75rem,1.5vw,1rem)] h-[clamp(0.75rem,1.5vw,1rem)] text-fuchsia-400" />
            <span className="font-medium tracking-wide uppercase">Curated Aesthetics</span>
          </motion.div>
          <motion.h2 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1, duration: 0.7, ease: "easeOut" }}
            className="font-heading text-[clamp(2.5rem,6vw,5.5rem)] font-medium tracking-tighter mb-[clamp(1rem,2vw,2rem)] text-white leading-[1.1]"
          >
            Infinite Styles. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 via-pink-400 to-fuchsia-400 bg-[length:200%_auto] animate-gradient">Zero Prompting.</span>
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.7, ease: "easeOut" }}
            className="text-[clamp(0.875rem,1.5vw,1.25rem)] text-zinc-400 font-light max-w-2xl mx-auto leading-relaxed"
          >
            Choose from our library of studio-grade presets. From minimalist editorial to vibrant cyberpunk, find the perfect aesthetic for your brand in one click.
          </motion.p>
        </div>

        <div className="flex flex-row gap-[clamp(0.5rem,1vw,1rem)] h-[clamp(24rem,50vw,40rem)] w-full">
          {presets.map((preset, index) => {
            const isHovered = hoveredIndex === index;
            const isAnyHovered = hoveredIndex !== null;
            
            return (
              <motion.div
                key={preset.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.6, delay: index * 0.1, ease: "easeOut" }}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                className={`group relative rounded-[clamp(1rem,2vw,2rem)] overflow-hidden bg-zinc-950 border border-white/10 transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] cursor-pointer flex flex-col ${preset.borderColor} ${preset.glowColor}`}
                style={{
                  flex: isHovered ? 2 : isAnyHovered ? 0.8 : 1,
                }}
              >
                {/* Full Height Image */}
                <div className="absolute inset-0 w-full h-full overflow-hidden">
                  <motion.img 
                    src={preset.image} 
                    alt={preset.name}
                    className="w-full h-full object-cover transition-transform duration-[1.5s] ease-[cubic-bezier(0.25,1,0.5,1)]"
                    style={{
                      transform: isHovered ? 'scale(1.05)' : 'scale(1)',
                      filter: isHovered ? 'brightness(1.1) contrast(1.1)' : isAnyHovered ? 'brightness(0.5) grayscale(0.5)' : 'brightness(0.8)',
                    }}
                  />
                  {/* Overlay Gradients */}
                  <div className={`absolute inset-0 bg-gradient-to-t ${preset.color} mix-blend-overlay transition-opacity duration-700 ${isHovered ? 'opacity-80' : 'opacity-30'}`} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-90" />
                  
                  {/* Sweeping Light Effect on Hover */}
                  <motion.div 
                    className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12 -translate-x-full"
                    animate={isHovered ? { translateX: ['-100%', '200%'] } : { translateX: '-100%' }}
                    transition={{ duration: 1.5, ease: "easeInOut" }}
                  />
                </div>

                {/* Content Container */}
                <div className="relative z-20 p-[clamp(1rem,2vw,2rem)] flex flex-col h-full justify-end">
                  <div className="transform transition-transform duration-500 ease-out" style={{ transform: isHovered ? 'translateY(0)' : 'translateY(clamp(1rem,2vw,2rem))' }}>
                    <div className="flex items-center gap-[clamp(0.5rem,1vw,0.75rem)] mb-[clamp(0.5rem,1vw,1rem)]">
                      <div className={`w-[clamp(2rem,3vw,3rem)] h-[clamp(2rem,3vw,3rem)] rounded-full bg-black/50 backdrop-blur-md border border-white/10 flex items-center justify-center transition-colors duration-500 ${isHovered ? 'border-white/30' : ''}`}>
                        <preset.icon className={`w-[clamp(1rem,1.5vw,1.5rem)] h-[clamp(1rem,1.5vw,1.5rem)] ${preset.iconColor}`} />
                      </div>
                      <h3 className={`font-heading text-[clamp(1.25rem,2vw,2rem)] font-medium text-white whitespace-nowrap transition-all duration-500 ${isHovered ? 'opacity-100' : 'opacity-90'}`}>
                        {preset.name}
                      </h3>
                    </div>
                    
                    <div className={`overflow-hidden transition-all duration-500 ease-in-out ${isHovered ? 'max-h-[100px] opacity-100' : 'max-h-0 opacity-0'}`}>
                      <p className="text-[clamp(0.75rem,1.2vw,1rem)] text-zinc-300 leading-relaxed mb-[clamp(1rem,2vw,1.5rem)]">
                        {preset.desc}
                      </p>
                      <div className="flex items-center text-[clamp(0.6rem,1vw,0.875rem)] font-mono text-white uppercase tracking-widest">
                        <span>Apply Preset</span>
                        <ArrowRight className="w-[clamp(0.75rem,1.2vw,1rem)] h-[clamp(0.75rem,1.2vw,1rem)] ml-2" />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
