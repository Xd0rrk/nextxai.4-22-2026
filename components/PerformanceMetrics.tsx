'use client';

import { motion } from 'motion/react';

export function PerformanceMetrics() {
  return (
    <section className="py-[clamp(4rem,10vw,12rem)] relative z-10 border-t border-white/5 bg-[#030303] overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[clamp(300px,80vw,800px)] h-[clamp(150px,40vw,400px)] bg-emerald-500/10 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay pointer-events-none" />

      <div className="max-w-7xl mx-auto px-[clamp(1rem,4vw,1.5rem)] relative z-10">
        <div className="flex flex-col items-center justify-center mb-[clamp(3rem,8vw,6rem)] gap-[clamp(1rem,4vw,2rem)] text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            <div className="inline-flex items-center gap-[clamp(0.25rem,0.5vw,0.5rem)] px-[clamp(0.75rem,1.5vw,1.25rem)] py-[clamp(0.25rem,0.5vw,0.5rem)] rounded-full bg-white/5 border border-white/10 text-emerald-300 text-[clamp(0.6rem,1vw,0.875rem)] mb-[clamp(1rem,2vw,2rem)] shadow-[0_0_20px_rgba(52,211,153,0.05)] backdrop-blur-md">
              <span className="font-medium tracking-wide uppercase">Real-time Data Visualization</span>
            </div>
            <h2 className="font-heading text-[clamp(2.5rem,6vw,5rem)] font-medium tracking-tighter mb-[clamp(0.5rem,2vw,1rem)] text-white leading-[1.1]">
              Market <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">Performance</span>
            </h2>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
            className="flex flex-col sm:flex-row gap-[clamp(1rem,2vw,2rem)] font-mono text-[clamp(0.6rem,1vw,0.875rem)] bg-zinc-950/80 p-[clamp(0.75rem,1.5vw,1rem)] rounded-[clamp(0.75rem,2vw,1.5rem)] border border-white/10 backdrop-blur-xl shrink-0 shadow-[0_0_30px_rgba(0,0,0,0.5)]"
          >
            <div className="flex items-center gap-[clamp(0.5rem,1vw,0.75rem)] px-[clamp(0.5rem,1vw,1rem)]">
              <div className="w-[clamp(0.5rem,1vw,0.75rem)] h-[clamp(0.5rem,1vw,0.75rem)] rounded-full bg-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.8)] animate-pulse" />
              <span className="text-white font-medium tracking-wide">NexTxAi Assets</span>
            </div>
            <div className="hidden sm:block w-px h-full bg-white/10" />
            <div className="flex items-center gap-[clamp(0.5rem,1vw,0.75rem)] px-[clamp(0.5rem,1vw,1rem)]">
              <div className="w-[clamp(0.5rem,1vw,0.75rem)] h-[clamp(0.5rem,1vw,0.75rem)] rounded-full bg-zinc-600" />
              <span className="text-zinc-400 tracking-wide">Standard Photos</span>
            </div>
          </motion.div>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.3, ease: "easeOut" }}
          className="relative w-full h-[clamp(20rem,50vw,40rem)] bg-zinc-950/40 border border-white/10 rounded-[clamp(1.5rem,4vw,3rem)] p-[clamp(1.5rem,4vw,3rem)] overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] backdrop-blur-2xl group"
        >
          {/* Animated Grid Lines */}
          <div className="absolute inset-0 flex flex-col justify-between p-[clamp(1.5rem,4vw,3rem)] pointer-events-none opacity-20">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="relative w-full h-[1px] bg-white/10">
                <motion.div 
                  className="absolute top-0 left-0 h-full w-[10%] bg-gradient-to-r from-transparent via-white to-transparent"
                  animate={{ left: ['-10%', '110%'] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "linear", delay: i * 0.2 }}
                />
              </div>
            ))}
          </div>
          
          {/* Chart Area */}
          <div className="relative w-full h-full mt-[clamp(0.5rem,1.5vw,1rem)]">
            <svg viewBox="0 0 1000 300" preserveAspectRatio="none" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="chart-gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34d399" stopOpacity="0.4" />
                  <stop offset="50%" stopColor="#34d399" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
                </linearGradient>
                <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="12" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                <filter id="glow-small" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {/* Standard Photos Line (Static) */}
              <path 
                d="M0,250 L200,240 L400,245 L600,230 L800,235 L1000,220" 
                fill="none" 
                stroke="#3f3f46" 
                strokeWidth="4" 
                strokeLinecap="round"
                strokeLinejoin="round"
                className="opacity-50 group-hover:opacity-30 transition-opacity duration-500"
              />
              
              {/* NexTxAi Line (Animated) */}
              <motion.path 
                d="M0,250 L200,210 L400,150 L600,120 L800,60 L1000,20" 
                fill="none" 
                stroke="#34d399" 
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#glow-small)"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                transition={{ duration: 2.5, ease: "easeInOut" }}
                viewport={{ once: true, margin: "-100px" }}
              />
              
              {/* Gradient Fill under NexTxAi Line */}
              <motion.path 
                d="M0,250 L200,210 L400,150 L600,120 L800,60 L1000,20 L1000,300 L0,300 Z" 
                fill="url(#chart-gradient)" 
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ duration: 2.5, ease: "easeInOut" }}
                viewport={{ once: true, margin: "-100px" }}
              />

              {/* Data Points (Glowing Dots) */}
              {[
                { cx: 200, cy: 210, delay: 0.5 },
                { cx: 400, cy: 150, delay: 1.0 },
                { cx: 600, cy: 120, delay: 1.5 },
                { cx: 800, cy: 60, delay: 2.0 },
                { cx: 1000, cy: 20, delay: 2.5 },
              ].map((point, i) => (
                <motion.circle
                  key={i}
                  cx={point.cx}
                  cy={point.cy}
                  r="8"
                  fill="#ffffff"
                  stroke="#34d399"
                  strokeWidth="4"
                  filter="url(#glow)"
                  initial={{ scale: 0, opacity: 0 }}
                  whileInView={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5, delay: point.delay, type: "spring" }}
                  viewport={{ once: true, margin: "-100px" }}
                  className="cursor-pointer hover:scale-150 transition-transform duration-300"
                />
              ))}
            </svg>
          </div>
          
          {/* Y-Axis Labels */}
          <div className="absolute left-[clamp(1rem,3vw,2.5rem)] top-[clamp(1.5rem,4vw,3rem)] bottom-[clamp(1.5rem,4vw,3rem)] flex flex-col justify-between text-[clamp(0.5rem,1vw,0.875rem)] font-mono text-zinc-500 pointer-events-none">
            <span>+60%</span>
            <span>+40%</span>
            <span>+20%</span>
            <span>0%</span>
            <span>-20%</span>
            <span>-40%</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
