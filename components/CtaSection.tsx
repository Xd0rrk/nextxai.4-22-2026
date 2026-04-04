'use client';

import { motion } from 'motion/react';
import { ArrowRight, Sparkles, Zap } from 'lucide-react';

export function CtaSection() {
  return (
    <section className="py-[clamp(6rem,15vw,14rem)] relative z-10 overflow-hidden bg-[#030303] border-t border-white/5">
      {/* Massive Animated Background Glows */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none mix-blend-screen">
        <motion.div 
          animate={{ 
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
            rotate: [0, 90, 0]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute w-[clamp(300px,60vw,800px)] h-[clamp(300px,60vw,800px)] bg-emerald-500/20 blur-[150px] rounded-full translate-x-1/4" 
        />
        <motion.div 
          animate={{ 
            scale: [1.2, 1, 1.2],
            opacity: [0.2, 0.4, 0.2],
            rotate: [0, -90, 0]
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          className="absolute w-[clamp(400px,80vw,1000px)] h-[clamp(250px,50vw,600px)] bg-cyan-500/20 blur-[150px] rounded-full -translate-x-1/4" 
        />
        <motion.div 
          animate={{ 
            scale: [1, 1.5, 1],
            opacity: [0.1, 0.3, 0.1],
          }}
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
          className="absolute w-[clamp(250px,50vw,600px)] h-[clamp(250px,50vw,600px)] bg-violet-500/20 blur-[150px] rounded-full translate-y-1/4" 
        />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay" />
      </div>
      
      <div className="max-w-5xl mx-auto px-[clamp(1rem,4vw,1.5rem)] text-center relative z-10 flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 40 }}
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          viewport={{ once: true }}
          className="flex flex-col items-center"
        >
          <div className="inline-flex items-center gap-[clamp(0.25rem,0.5vw,0.5rem)] px-[clamp(0.75rem,1.5vw,1.25rem)] py-[clamp(0.25rem,0.5vw,0.5rem)] rounded-full bg-white/5 border border-white/10 text-emerald-300 text-[clamp(0.6rem,1vw,0.875rem)] mb-[clamp(1.5rem,3vw,2.5rem)] shadow-[0_0_20px_rgba(52,211,153,0.1)] backdrop-blur-md">
            <span className="w-[clamp(0.25rem,0.5vw,0.5rem)] h-[clamp(0.25rem,0.5vw,0.5rem)] rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
            <span className="font-medium tracking-wide uppercase">System Online & Ready</span>
          </div>

          <h2 className="font-heading text-[clamp(3rem,8vw,6rem)] font-medium tracking-tighter mb-[clamp(1rem,2vw,2rem)] text-white leading-[1.1]">
            Initialize <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-cyan-400 to-emerald-400 bg-[length:200%_auto] animate-gradient">Deployment</span>
          </h2>
          
          <p className="text-[clamp(1rem,2vw,1.5rem)] text-zinc-400 font-light max-w-2xl mx-auto leading-relaxed mb-[clamp(3rem,6vw,5rem)]">
            Stop prompting. Start producing. Join the top-tier brands using NexTxAi to deploy high-converting product imagery at scale.
          </p>

          {/* Interactive Glowing Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="group relative inline-flex items-center justify-center gap-[clamp(0.5rem,1vw,0.75rem)] px-[clamp(2rem,4vw,3rem)] py-[clamp(1rem,2vw,1.5rem)] bg-white text-black rounded-full font-medium text-[clamp(1rem,1.5vw,1.25rem)] overflow-hidden transition-all duration-300 hover:shadow-[0_0_40px_rgba(255,255,255,0.3)]"
          >
            <span className="relative z-10 flex items-center gap-2">
              <Zap className="w-[clamp(1rem,1.5vw,1.25rem)] h-[clamp(1rem,1.5vw,1.25rem)]" />
              Start Generating Free
            </span>
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 via-cyan-400 to-emerald-400 opacity-0 group-hover:opacity-20 transition-opacity duration-300" />
            <ArrowRight className="relative z-10 w-[clamp(1rem,1.5vw,1.25rem)] h-[clamp(1rem,1.5vw,1.25rem)] group-hover:translate-x-1 transition-transform duration-300" />
          </motion.button>
          
          <p className="mt-[clamp(1rem,2vw,1.5rem)] text-[clamp(0.6rem,1vw,0.875rem)] text-zinc-500 font-mono">
            No credit card required. 50 free credits on signup.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
