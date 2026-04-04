'use client';

import { motion, useMotionTemplate, useMotionValue } from 'motion/react';
import { MouseEvent, useState } from 'react';
import { Layers, Focus, Sun, Maximize, Zap, Sparkles, Image as ImageIcon, Box } from 'lucide-react';

function BentoCard({
  children,
  className = '',
  glowColor = 'rgba(255, 255, 255, 0.1)',
}: {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
}) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const [isHovered, setIsHovered] = useState(false);

  function handleMouseMove({ currentTarget, clientX, clientY }: MouseEvent) {
    const { left, top } = currentTarget.getBoundingClientRect();
    mouseX.set(clientX - left);
    mouseY.set(clientY - top);
  }

  return (
    <motion.div
      className={`relative overflow-hidden rounded-3xl bg-zinc-950 border border-white/10 group ${className}`}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      <motion.div
        className="pointer-events-none absolute -inset-px rounded-3xl opacity-0 transition duration-300 group-hover:opacity-100"
        style={{
          background: useMotionTemplate`
            radial-gradient(
              600px circle at ${mouseX}px ${mouseY}px,
              ${glowColor},
              transparent 80%
            )
          `,
        }}
      />
      <div className="relative h-full w-full p-[clamp(1rem,2.5vw,2rem)] flex flex-col z-10">
        {children}
      </div>
    </motion.div>
  );
}

const PresetDiagram = () => (
  <div className="absolute right-0 top-0 bottom-0 w-1/2 overflow-hidden pointer-events-none flex items-center justify-center opacity-40 group-hover:opacity-100 transition-opacity duration-700">
    <div className="relative w-full h-full flex items-center justify-center">
      {/* Abstract UI representation */}
      <div className="w-[clamp(8rem,16vw,16rem)] h-[clamp(8rem,16vw,16rem)] relative">
        <motion.div 
          className="absolute inset-0 border border-cyan-500/30 rounded-[clamp(0.5rem,1vw,1rem)] bg-cyan-500/5 backdrop-blur-sm"
          animate={{ rotateY: [0, 10, 0], rotateX: [0, 5, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          style={{ transformPerspective: 1000 }}
        >
          <div className="absolute top-[clamp(0.5rem,1vw,1rem)] left-[clamp(0.5rem,1vw,1rem)] right-[clamp(0.5rem,1vw,1rem)] h-[clamp(0.25rem,0.5vw,0.5rem)] bg-cyan-500/20 rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-cyan-400 w-1/3 rounded-full"
              animate={{ x: ["0%", "200%", "0%"] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>
          <div className="absolute top-[clamp(1.5rem,3vw,2.5rem)] left-[clamp(0.5rem,1vw,1rem)] right-[clamp(0.5rem,1vw,1rem)] bottom-[clamp(0.5rem,1vw,1rem)] grid grid-cols-2 gap-[clamp(0.25rem,0.5vw,0.5rem)]">
            {[1, 2, 3, 4].map((i) => (
              <motion.div 
                key={i}
                className="bg-cyan-500/10 rounded-[clamp(0.25rem,0.5vw,0.5rem)] border border-cyan-500/20"
                whileHover={{ scale: 1.05, backgroundColor: "rgba(6, 182, 212, 0.2)" }}
              />
            ))}
          </div>
        </motion.div>
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 to-transparent w-1/3 left-0" />
    </div>
  </div>
);

const EdgeDiagram = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none flex items-center justify-center opacity-30 group-hover:opacity-80 transition-opacity duration-700">
    <div className="relative w-[clamp(4rem,8vw,8rem)] h-[clamp(4rem,8vw,8rem)]">
      <motion.div 
        className="absolute inset-0 border-2 border-dashed border-fuchsia-500/50 rounded-[clamp(0.5rem,1vw,0.75rem)]"
        animate={{ rotate: 360 }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
      />
      <motion.div 
        className="absolute inset-[clamp(0.25rem,0.5vw,0.5rem)] bg-fuchsia-500/10 rounded-[clamp(0.25rem,0.5vw,0.5rem)] backdrop-blur-md border border-fuchsia-500/30"
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <Focus className="w-[clamp(1rem,2vw,2rem)] h-[clamp(1rem,2vw,2rem)] text-fuchsia-400 opacity-50" />
        </div>
      </motion.div>
      <motion.div 
        className="absolute left-0 right-0 h-px bg-fuchsia-400 shadow-[0_0_10px_#d946ef]"
        animate={{ top: ["0%", "100%", "0%"] }}
        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
      />
    </div>
  </div>
);

const LightDiagram = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none flex items-center justify-center opacity-30 group-hover:opacity-80 transition-opacity duration-700">
    <div className="relative w-[clamp(5rem,10vw,10rem)] h-[clamp(5rem,10vw,10rem)]">
      <motion.div 
        className="absolute top-[clamp(0.5rem,1vw,1rem)] left-[clamp(0.5rem,1vw,1rem)] w-[clamp(0.75rem,1.5vw,1.5rem)] h-[clamp(0.75rem,1.5vw,1.5rem)] bg-amber-400 rounded-full blur-[4px]"
        animate={{ 
          x: [0, 80, 80, 0, 0], 
          y: [0, 0, 80, 80, 0] 
        }}
        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-[clamp(2rem,4vw,4rem)] h-[clamp(2rem,4vw,4rem)] bg-zinc-800 rounded-full shadow-[inset_-10px_-10px_20px_rgba(0,0,0,0.8)] border border-white/5" />
      </div>
      <motion.div 
        className="absolute top-[70%] left-1/2 -translate-x-1/2 w-[clamp(3rem,6vw,6rem)] h-[clamp(0.5rem,1vw,1rem)] bg-black rounded-[100%] blur-md"
        animate={{ 
          x: [-20, 20, 20, -20, -20],
          opacity: [0.3, 0.6, 0.6, 0.3, 0.3]
        }}
        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
      />
    </div>
  </div>
);

const ExportDiagram = () => (
  <div className="absolute right-0 top-0 bottom-0 w-1/2 overflow-hidden pointer-events-none flex items-center justify-center opacity-30 group-hover:opacity-80 transition-opacity duration-700">
    <div className="grid grid-cols-8 gap-[clamp(0.125rem,0.25vw,0.25rem)] p-[clamp(0.5rem,1vw,1rem)] transform rotate-12 scale-[clamp(1,1.5vw,1.5)]">
      {Array.from({ length: 64 }).map((_, i) => (
        <motion.div 
          key={i}
          className="w-[clamp(0.5rem,1vw,1rem)] h-[clamp(0.5rem,1vw,1rem)] bg-emerald-500/20 rounded-sm"
          animate={{ opacity: [0.2, 1, 0.2] }}
          transition={{ 
            duration: 2, 
            repeat: Infinity, 
            delay: (i % 8) * 0.1 + Math.floor(i / 8) * 0.1 
          }}
        />
      ))}
    </div>
    <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 to-transparent w-1/2 left-0" />
  </div>
);

export function FeaturesBento() {
  return (
    <section className="py-[clamp(4rem,10vw,8rem)] relative z-10 bg-[#030303] overflow-hidden">
      {/* Dynamic Background Elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div 
          className="absolute top-0 left-1/4 w-[clamp(200px,40vw,500px)] h-[clamp(200px,40vw,500px)] bg-cyan-500/5 rounded-full blur-[120px]"
          animate={{ x: [-50, 50, -50], y: [-20, 20, -20] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div 
          className="absolute bottom-0 right-1/4 w-[clamp(250px,50vw,600px)] h-[clamp(250px,50vw,600px)] bg-emerald-500/5 rounded-full blur-[150px]"
          animate={{ x: [50, -50, 50], y: [20, -20, 20] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay" />
      </div>

      <div className="max-w-7xl mx-auto px-[clamp(1rem,3vw,1.5rem)] relative z-10">
        <div className="mb-[clamp(3rem,8vw,8rem)] text-center max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="inline-flex items-center gap-[clamp(0.25rem,0.5vw,0.5rem)] px-[clamp(0.5rem,1vw,1rem)] py-[clamp(0.25rem,0.5vw,0.5rem)] rounded-full bg-white/5 border border-white/10 text-zinc-300 text-[clamp(0.6rem,1vw,0.875rem)] mb-[clamp(1rem,2vw,2rem)] shadow-[0_0_20px_rgba(255,255,255,0.05)] backdrop-blur-md"
          >
            <Sparkles className="w-[clamp(0.75rem,1.5vw,1rem)] h-[clamp(0.75rem,1.5vw,1rem)] text-cyan-400" />
            <span className="font-medium tracking-wide">Core Infrastructure</span>
          </motion.div>
          <motion.h2 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1, duration: 0.7, ease: "easeOut" }}
            className="font-heading text-[clamp(2rem,6vw,5rem)] font-medium tracking-tighter mb-[clamp(1rem,2vw,2rem)] text-white leading-[1.1]"
          >
            Engineered for <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-emerald-400 to-cyan-400 bg-[length:200%_auto] animate-gradient">Precision</span>
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.7, ease: "easeOut" }}
            className="text-[clamp(0.875rem,2vw,1.5rem)] text-zinc-400 font-light max-w-2xl mx-auto leading-relaxed"
          >
            Our deterministic engine replaces unpredictable prompting with precise, repeatable parameters. Get exactly what you want, every single time.
          </motion.p>
        </div>

        <div className="grid grid-cols-3 gap-[clamp(0.5rem,1.5vw,1.5rem)] auto-rows-[clamp(12rem,25vw,32rem)]">
          
          {/* Feature 1: Preset-Driven (Large) */}
          <BentoCard className="col-span-2 group/card" glowColor="rgba(34, 211, 238, 0.2)">
            <PresetDiagram />
            <div className="relative z-10 max-w-[60%] h-full flex flex-col justify-center">
              <div className="w-[clamp(2rem,4vw,3rem)] h-[clamp(2rem,4vw,3rem)] rounded-[clamp(0.5rem,1vw,0.75rem)] bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mb-[clamp(0.5rem,1.5vw,1.5rem)] text-cyan-400 group-hover/card:scale-110 transition-transform duration-500">
                <Layers className="w-[clamp(1rem,2vw,1.5rem)] h-[clamp(1rem,2vw,1.5rem)]" />
              </div>
              <h3 className="font-heading text-[clamp(1.25rem,3vw,2.25rem)] font-medium text-white mb-[clamp(0.5rem,1vw,1rem)] leading-tight">Preset-Driven Generation</h3>
              <p className="text-[clamp(0.6rem,1.2vw,1.125rem)] text-zinc-400 mb-[clamp(1rem,2vw,2rem)] leading-relaxed">
                Zero prompting required. Select a style, and our deterministic engine applies precise parameters for lighting, camera angle, and material properties.
              </p>
              <div className="flex flex-col gap-[clamp(0.25rem,1vw,1rem)]">
                {['Lighting Fixed', 'Camera Angle Locked', 'Material Preserved'].map((item, i) => (
                  <div key={i} className="flex items-center gap-[clamp(0.5rem,1vw,1rem)] text-[clamp(0.5rem,1vw,1rem)] text-zinc-300 font-mono">
                    <div className="w-[clamp(0.25rem,0.5vw,0.5rem)] h-[clamp(0.25rem,0.5vw,0.5rem)] rounded-full bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.8)] shrink-0" />
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </BentoCard>

          {/* Feature 2: Neural Edge (Small) */}
          <BentoCard glowColor="rgba(217, 70, 239, 0.2)" className="group/card">
            <EdgeDiagram />
            <div className="relative z-10 h-full flex flex-col justify-end">
              <div className="w-[clamp(1.5rem,3vw,2.5rem)] h-[clamp(1.5rem,3vw,2.5rem)] rounded-[clamp(0.5rem,1vw,0.75rem)] bg-fuchsia-500/10 border border-fuchsia-500/20 flex items-center justify-center mb-[clamp(0.5rem,1vw,1rem)] text-fuchsia-400 group-hover/card:scale-110 transition-transform duration-500">
                <Box className="w-[clamp(0.75rem,1.5vw,1.25rem)] h-[clamp(0.75rem,1.5vw,1.25rem)]" />
              </div>
              <h3 className="font-heading text-[clamp(1rem,2vw,1.5rem)] font-medium text-white mb-[clamp(0.25rem,0.5vw,0.5rem)]">Neural Edge</h3>
              <p className="text-[clamp(0.5rem,1vw,1rem)] text-zinc-400 leading-relaxed">
                Flawless subject isolation with sub-pixel accuracy, preserving complex edges and transparencies.
              </p>
            </div>
          </BentoCard>

          {/* Feature 3: Relighting (Small) */}
          <BentoCard glowColor="rgba(251, 191, 36, 0.2)" className="group/card">
            <LightDiagram />
            <div className="relative z-10 h-full flex flex-col justify-end">
              <div className="w-[clamp(1.5rem,3vw,2.5rem)] h-[clamp(1.5rem,3vw,2.5rem)] rounded-[clamp(0.5rem,1vw,0.75rem)] bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-[clamp(0.5rem,1vw,1rem)] text-amber-400 group-hover/card:scale-110 transition-transform duration-500">
                <Sun className="w-[clamp(0.75rem,1.5vw,1.25rem)] h-[clamp(0.75rem,1.5vw,1.25rem)]" />
              </div>
              <h3 className="font-heading text-[clamp(1rem,2vw,1.5rem)] font-medium text-white mb-[clamp(0.25rem,0.5vw,0.5rem)]">Dynamic Relighting</h3>
              <p className="text-[clamp(0.5rem,1vw,1rem)] text-zinc-400 leading-relaxed">
                Physically based rendering (PBR) casts accurate shadows and reflections based on the chosen preset.
              </p>
            </div>
          </BentoCard>

          {/* Feature 4: Studio 4K Export (Large) */}
          <BentoCard className="col-span-2 group/card" glowColor="rgba(16, 185, 129, 0.2)">
            <ExportDiagram />
            <div className="relative z-10 max-w-[60%] h-full flex flex-col justify-center">
              <div className="w-[clamp(2rem,4vw,3rem)] h-[clamp(2rem,4vw,3rem)] rounded-[clamp(0.5rem,1vw,0.75rem)] bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-[clamp(0.5rem,1.5vw,1.5rem)] text-emerald-400 group-hover/card:scale-110 transition-transform duration-500">
                <ImageIcon className="w-[clamp(1rem,2vw,1.5rem)] h-[clamp(1rem,2vw,1.5rem)]" />
              </div>
              <h3 className="font-heading text-[clamp(1.25rem,3vw,2.25rem)] font-medium text-white mb-[clamp(0.5rem,1vw,1rem)] leading-tight">Studio 4K Export</h3>
              <p className="text-[clamp(0.6rem,1.2vw,1.125rem)] text-zinc-400 mb-[clamp(1rem,2vw,2rem)] leading-relaxed">
                Cloud rendering delivers ultra-high-resolution, studio-grade assets ready for immediate deployment across all e-commerce channels.
              </p>
              <div className="flex gap-[clamp(1rem,3vw,3rem)]">
                <div>
                  <div className="font-mono text-[clamp(1rem,2.5vw,1.875rem)] text-white mb-[clamp(0.25rem,0.5vw,0.5rem)]">4096px</div>
                  <div className="text-[clamp(0.4rem,0.8vw,0.875rem)] text-zinc-500 uppercase tracking-widest font-medium">Resolution</div>
                </div>
                <div>
                  <div className="font-mono text-[clamp(1rem,2.5vw,1.875rem)] text-white mb-[clamp(0.25rem,0.5vw,0.5rem)]">Lossless</div>
                  <div className="text-[clamp(0.4rem,0.8vw,0.875rem)] text-zinc-500 uppercase tracking-widest font-medium">Fidelity</div>
                </div>
              </div>
            </div>
          </BentoCard>

        </div>
      </div>
    </section>
  );
}
