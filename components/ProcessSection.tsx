'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useMotionTemplate } from 'motion/react';
import { Upload, Cpu, ImageIcon, Terminal } from 'lucide-react';
import { GlassEffect, GlassFilter } from './ui/liquid-glass';
import { GeneratedImage } from './GeneratedImage';

const steps = [
  {
    id: '01',
    name: 'INGEST & ANALYZE',
    description: 'Upload raw photos. AI instantly maps 3D geometry, lighting, and material properties for optimal processing.',
    icon: Upload,
    stat: '0.12s latency',
    color: 'from-cyan-500/20 to-cyan-500/0',
    iconColor: 'text-cyan-400',
    bgGlow: 'bg-cyan-500/10',
    borderColor: 'border-cyan-500/30',
    dotColor: 'bg-cyan-400',
    spotlightColor: 'rgba(34, 211, 238, 0.15)',
    laserColor: 'rgba(34, 211, 238, 0.8)',
    waveformColor: 'bg-cyan-400',
    imagePrompt: "A sleek, futuristic 3D wireframe of a camera lens being scanned by glowing cyan lasers. The image should have bold, modern typography that clearly says 'INGEST & ANALYZE'. Dark mode, cyan accents, high-tech, UI design."
  },
  {
    id: '02',
    name: 'APPLY PRESET',
    description: 'Select a style. The deterministic engine applies precise parameters without unpredictable prompt variance.',
    icon: Cpu,
    stat: '100% consistency',
    color: 'from-emerald-500/20 to-emerald-500/0',
    iconColor: 'text-emerald-400',
    bgGlow: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/30',
    dotColor: 'bg-emerald-400',
    spotlightColor: 'rgba(16, 185, 129, 0.15)',
    laserColor: 'rgba(16, 185, 129, 0.8)',
    waveformColor: 'bg-emerald-400',
    imagePrompt: "A sleek product photography setup with glowing emerald lights applying a style preset to a modern bottle. The image should have bold, modern typography that clearly says 'APPLY PRESET'. Dark mode, emerald green accents, high-tech, UI design."
  },
  {
    id: '03',
    name: 'RENDER & DEPLOY',
    description: 'Cloud rendering delivers 4K, studio-grade assets ready for immediate deployment across all channels.',
    icon: ImageIcon,
    stat: '4K resolution',
    color: 'from-violet-500/20 to-violet-500/0',
    iconColor: 'text-violet-400',
    bgGlow: 'bg-violet-500/10',
    borderColor: 'border-violet-500/30',
    dotColor: 'bg-violet-400',
    spotlightColor: 'rgba(139, 92, 246, 0.15)',
    laserColor: 'rgba(139, 92, 246, 0.8)',
    waveformColor: 'bg-violet-400',
    imagePrompt: "A stunning 4K photorealistic render of a luxury watch ready for e-commerce. The image should have bold, modern typography that clearly says 'RENDER & DEPLOY'. Dark mode, violet accents, high-tech, UI design."
  },
];

const DataTicker = () => {
  const [text, setText] = useState("0x0000");
  useEffect(() => {
    const interval = setInterval(() => {
      setText("0x" + Math.floor(Math.random()*16777215).toString(16).toUpperCase().padStart(6, '0'));
    }, 150);
    return () => clearInterval(interval);
  }, []);
  return <span className="font-mono text-[10px] text-zinc-500 bg-black/50 px-1 rounded border border-white/5">{text}</span>;
};

const Waveform = ({ color }: { color: string }) => (
  <div className="flex items-end gap-[2px] h-4 opacity-50 group-hover:opacity-100 transition-opacity duration-300">
    {[...Array(5)].map((_, i) => (
      <motion.div
        key={i}
        className={`w-1 rounded-t-sm ${color}`}
        animate={{ height: ['20%', '100%', '20%'] }}
        transition={{ duration: 0.8 + (i * 0.2), repeat: Infinity, delay: i * 0.1 }}
      />
    ))}
  </div>
);

const FloatingBackgroundElements = () => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {/* Animated Grid */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)`,
          backgroundSize: '40px 40px',
          maskImage: 'radial-gradient(circle at center, black, transparent 80%)',
        }}
      />

      {/* Floating Orbs */}
      <motion.div
        animate={{ x: [0, 100, -100, 0], y: [0, -100, 100, 0], scale: [1, 1.2, 0.8, 1] }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-1/4 left-1/4 w-[clamp(15rem,30vw,30rem)] h-[clamp(15rem,30vw,30rem)] bg-cyan-500/20 rounded-full blur-[100px] mix-blend-screen"
      />
      <motion.div
        animate={{ x: [0, -150, 150, 0], y: [0, 150, -150, 0], scale: [1, 1.5, 0.9, 1] }}
        transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-1/2 right-1/4 w-[clamp(20rem,40vw,40rem)] h-[clamp(20rem,40vw,40rem)] bg-emerald-500/15 rounded-full blur-[120px] mix-blend-screen"
      />
      <motion.div
        animate={{ x: [0, 100, -50, 0], y: [0, 50, -100, 0], scale: [1, 1.1, 0.9, 1] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-1/4 left-1/2 w-[clamp(15rem,30vw,30rem)] h-[clamp(15rem,30vw,30rem)] bg-violet-500/20 rounded-full blur-[100px] mix-blend-screen"
      />

      {/* Floating Particles */}
      {Array.from({ length: 15 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 bg-white rounded-full blur-[1px]"
          style={{
            left: `${(i * 7) % 100}%`,
            top: `${(i * 13) % 100}%`,
          }}
          animate={{
            y: [0, -300],
            opacity: [0.5, 0]
          }}
          transition={{
            duration: (i % 5) + 5,
            repeat: Infinity,
            ease: "linear",
            delay: i * 0.2
          }}
        />
      ))}
    </div>
  );
};

const AnimatedConnector = () => (
  <div className="absolute top-[clamp(2rem,6vw,4rem)] left-[15%] right-[15%] h-[2px] z-0">
    <svg width="100%" height="100%" preserveAspectRatio="none" className="absolute inset-0">
      <motion.line
        x1="0" y1="1" x2="100%" y2="1"
        stroke="url(#line-gradient)"
        strokeWidth="2"
        strokeDasharray="8 8"
        animate={{ strokeDashoffset: [0, -32] }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
      />
      <defs>
        <linearGradient id="line-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(34, 211, 238, 0.1)" />
          <stop offset="50%" stopColor="rgba(16, 185, 129, 0.6)" />
          <stop offset="100%" stopColor="rgba(139, 92, 246, 0.1)" />
        </linearGradient>
      </defs>
    </svg>
    {/* Fast moving data packets */}
    <motion.div
      className="absolute top-0 w-[clamp(2rem,6vw,6rem)] h-[2px] bg-gradient-to-r from-transparent via-white to-transparent blur-[1px]"
      animate={{ left: ['0%', '100%'] }}
      transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
    />
    <motion.div
      className="absolute top-0 w-[clamp(1rem,3vw,3rem)] h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent blur-[1px]"
      animate={{ left: ['0%', '100%'] }}
      transition={{ duration: 1.8, repeat: Infinity, ease: "linear", delay: 0.7 }}
    />
  </div>
);

const PipelineCard = ({ step, index }: { step: any, index: number }) => {
  const ref = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const xPct = useMotionValue(0);
  const yPct = useMotionValue(0);

  const xSpring = useSpring(xPct, { stiffness: 300, damping: 30 });
  const ySpring = useSpring(yPct, { stiffness: 300, damping: 30 });

  const rotateX = useTransform(ySpring, [-0.5, 0.5], ["7deg", "-7deg"]);
  const rotateY = useTransform(xSpring, [-0.5, 0.5], ["-7deg", "7deg"]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    mouseX.set(clientX);
    mouseY.set(clientY);

    xPct.set(clientX / width - 0.5);
    yPct.set(clientY / height - 0.5);
  };

  const handleMouseLeave = () => {
    xPct.set(0);
    yPct.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: index * 0.2, ease: "easeOut" }}
      viewport={{ once: true, margin: "-100px" }}
      className="relative z-10 group h-full cursor-crosshair"
    >
      <GlassEffect className="rounded-[clamp(1rem,3vw,1.5rem)] p-[clamp(1rem,3vw,2.5rem)] h-full border border-white/10 group-hover:border-white/30 transition-colors duration-500">
        {/* Spotlight */}
        <motion.div
          className="pointer-events-none absolute -inset-px rounded-inherit opacity-0 transition duration-500 group-hover:opacity-100 z-40 mix-blend-screen"
          style={{
            background: useMotionTemplate`
              radial-gradient(
                400px circle at ${mouseX}px ${mouseY}px,
                ${step.spotlightColor},
                transparent 80%
              )
            `,
          }}
        />

        {/* Scanning Laser */}
        <motion.div
          className="absolute left-0 right-0 h-[2px] opacity-0 group-hover:opacity-100 z-50 pointer-events-none blur-[1px]"
          style={{ background: step.laserColor }}
          animate={{ top: ['-10%', '110%'] }}
          transition={{ duration: 2, ease: "linear", repeat: Infinity }}
        />

        {/* Card Internal Glow */}
        <div className={`absolute top-0 left-0 w-full h-[clamp(4rem,12vw,12rem)] bg-gradient-to-b ${step.color} opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none mix-blend-screen z-0`} />

        <div className="relative z-10 flex flex-col h-full" style={{ transform: "translateZ(30px)" }}>
          <div className="flex flex-col justify-between items-start mb-[clamp(1.5rem,4vw,3rem)] gap-4">
            <div className="flex items-center gap-4">
              <div className={`w-[clamp(2.5rem,6vw,4rem)] h-[clamp(2.5rem,6vw,4rem)] rounded-[clamp(0.5rem,1.5vw,1rem)] ${step.bgGlow} flex items-center justify-center border ${step.borderColor} ${step.iconColor} group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 shadow-[0_0_30px_rgba(0,0,0,0)] group-hover:shadow-[0_0_30px_inherit] backdrop-blur-md relative overflow-hidden shrink-0`}>
                <step.icon className="w-[clamp(1.25rem,3vw,1.75rem)] h-[clamp(1.25rem,3vw,1.75rem)] relative z-10" />
                {/* Icon background pulse */}
                <motion.div
                  className="absolute inset-0 bg-white/20 rounded-full blur-md"
                  animate={{ scale: [0.8, 1.5], opacity: [0.5, 0] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[clamp(0.5rem,1.5vw,0.875rem)] text-zinc-400 tracking-widest">{step.id}</span>
                <DataTicker />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Waveform color={step.waveformColor} />
            </div>
          </div>

          <div className="w-full h-[clamp(100px,15vw,180px)] mb-[clamp(1rem,3vw,2rem)] rounded-xl overflow-hidden border border-white/10 relative group-hover:border-white/30 transition-colors duration-500">
             <GeneratedImage prompt={step.imagePrompt} alt={step.name} className="w-full h-full object-cover" />
             <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-transparent to-transparent opacity-80" />
          </div>

          <h3 className="font-heading text-[clamp(1.25rem,2.5vw,1.75rem)] font-medium mb-[clamp(0.5rem,1.5vw,1rem)] tracking-wide text-white group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-zinc-400 transition-all duration-300">{step.name}</h3>
          <p className="text-[clamp(0.75rem,1.5vw,1rem)] text-zinc-300 leading-relaxed mb-[clamp(1rem,3vw,2.5rem)] drop-shadow-md flex-grow">{step.description}</p>

          <div className="flex items-center justify-between mt-auto pt-4 border-t border-white/10">
            <div className="inline-flex items-center gap-[clamp(0.25rem,1vw,0.75rem)] px-[clamp(0.5rem,1.5vw,1rem)] py-[clamp(0.25rem,1vw,0.5rem)] rounded-full bg-black/80 border border-white/10 font-mono text-[clamp(0.4rem,1vw,0.75rem)] text-zinc-200 uppercase tracking-wider backdrop-blur-xl shadow-lg">
              <div className={`w-[clamp(0.25rem,0.75vw,0.5rem)] h-[clamp(0.25rem,0.75vw,0.5rem)] rounded-full ${step.dotColor} animate-pulse shadow-[0_0_10px_inherit]`} />
              <span className="truncate">{step.stat}</span>
            </div>
            <Terminal className={`w-4 h-4 ${step.iconColor} opacity-50 group-hover:opacity-100 transition-opacity`} />
          </div>
        </div>
      </GlassEffect>
    </motion.div>
  );
};

export function ProcessSection() {
  return (
    <section className="py-[clamp(4rem,10vw,12rem)] relative z-10 border-t border-white/5 bg-[#030303] overflow-hidden">
      <GlassFilter />
      <FloatingBackgroundElements />

      <div className="max-w-7xl mx-auto px-[clamp(1rem,4vw,1.5rem)] relative z-10">
        <div className="mb-[clamp(3rem,8vw,6rem)] text-center">
          <h2 className="font-heading text-[clamp(2rem,5vw,4rem)] font-medium tracking-tight mb-[clamp(0.5rem,2vw,1rem)] text-white">The Processing Pipeline</h2>
          <p className="text-[clamp(0.75rem,1.5vw,0.875rem)] text-zinc-500 uppercase tracking-widest mx-auto">Deterministic • High-Throughput • Scalable</p>
        </div>
        
        <div className="grid grid-cols-3 gap-[clamp(0.5rem,3vw,4rem)] relative" style={{ perspective: '1000px' }}>
          <AnimatedConnector />
          {steps.map((step, i) => (
            <PipelineCard key={step.id} step={step} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
