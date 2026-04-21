'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function ElegantMonoBackground() {
  const [mounted, setMounted] = useState(false);
  const [windowSize, setWindowSize] = useState({ width: 1000, height: 1000 });

  useEffect(() => {
    setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    setMounted(true);

    const handleResize = () => {
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!mounted) {
    return <div className="fixed inset-0 z-0 bg-[#030303]" />;
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#030303]">
      {/* Subtle Grid Background */}
      <div 
        className="absolute inset-0 z-0 opacity-[0.15]"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
          maskImage: 'radial-gradient(circle at center, black 30%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(circle at center, black 30%, transparent 80%)'
        }}
      />

      {/* Floating Monochromatic Abstract Orbs */}
      <motion.div
        animate={{
          x: [0, 100, 0, -100, 0],
          y: [0, -50, 100, 50, 0],
          rotate: [0, 90, 180, 270, 360],
          scale: [1, 1.1, 0.9, 1.2, 1],
        }}
        transition={{ duration: 40, ease: "linear", repeat: Infinity }}
        className="absolute top-[10%] left-[20%] w-[50vw] h-[50vw] rounded-[100%] bg-zinc-400/[0.015] blur-[120px]"
      />

      <motion.div
        animate={{
          x: [0, -150, 0, 100, 0],
          y: [0, 100, -100, 50, 0],
          rotate: [360, 270, 180, 90, 0],
          scale: [1, 0.8, 1.2, 1.1, 1],
        }}
        transition={{ duration: 50, ease: "linear", repeat: Infinity }}
        className="absolute bottom-[10%] right-[10%] w-[60vw] h-[60vw] rounded-[100%] bg-white/[0.012] blur-[130px]"
      />

      <motion.div
        animate={{
          x: [-50, 50, -50],
          y: [-50, 50, -50],
          scale: [1, 1.2, 1],
        }}
        transition={{ duration: 35, ease: "easeInOut", repeat: Infinity }}
        className="absolute top-[40%] left-[40%] w-[30vw] h-[30vw] rounded-[100%] bg-zinc-600/[0.02] blur-[100px]"
      />



      {/* Floating Ash/Dust Particles */}
      {Array.from({ length: 40 }).map((_, i) => {
        const startX = Math.random() * windowSize.width;
        const startY = Math.random() * windowSize.height;
        const duration = Math.random() * 20 + 15;
        const size = Math.random() * 1.5 + 0.5;

        return (
          <motion.div
            key={`dust-${i}`}
            initial={{
              x: startX,
              y: startY,
              opacity: 0,
              scale: size
            }}
            animate={{
              y: [startY, startY - (Math.random() * 300 + 100)],
              x: [startX, startX + (Math.random() * 100 - 50)],
              opacity: [0, Math.random() * 0.4 + 0.2, 0],
            }}
            transition={{
              duration: duration,
              repeat: Infinity,
              ease: "linear",
              delay: Math.random() * 15 // staggering the start times
            }}
            className="absolute rounded-full bg-white"
            style={{
              width: size,
              height: size,
              boxShadow: `0 0 ${size * 2}px ${size}px rgba(255,255,255,0.15)`
            }}
          />
        );
      })}



      {/* Film grain noise overlay for premium cinematic texture */}
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.04] mix-blend-overlay pointer-events-none" />
      
      {/* Deep Vignette to focus center */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_0%,_#030303_120%)] opacity-90 pointer-events-none" />
    </div>
  );
}
