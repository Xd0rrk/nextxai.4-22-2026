'use client';

import { motion } from 'motion/react';
import { UploadCloud, Wand2, Download } from 'lucide-react';

const steps = [
  {
    number: '01',
    title: 'Upload Photo',
    description: 'Snap a picture with your phone or upload a raw product image. No green screen or professional lighting required.',
    icon: UploadCloud,
    color: 'from-emerald-400 to-emerald-600',
    glowColor: 'bg-emerald-500/20',
    iconColor: 'text-emerald-400',
  },
  {
    number: '02',
    title: 'Select Preset',
    description: 'Browse our curated library of aesthetic presets. Choose the vibe that perfectly matches your brand identity.',
    icon: Wand2,
    color: 'from-cyan-400 to-cyan-600',
    glowColor: 'bg-cyan-500/20',
    iconColor: 'text-cyan-400',
  },
  {
    number: '03',
    title: 'Export & Deploy',
    description: 'Get studio-quality, 4K product images in seconds. Instantly download and deploy to your storefront or socials.',
    icon: Download,
    color: 'from-violet-400 to-violet-600',
    glowColor: 'bg-violet-500/20',
    iconColor: 'text-violet-400',
  }
];

export function HowItWorksSection() {
  return (
    <section className="py-[clamp(5rem,12vw,12rem)] relative z-10 bg-[#030303] overflow-hidden border-t border-white/5">
      {/* Background Glows */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[clamp(20rem,40vw,40rem)] h-[clamp(20rem,40vw,40rem)] bg-emerald-500/10 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute bottom-0 right-1/4 w-[clamp(20rem,40vw,40rem)] h-[clamp(20rem,40vw,40rem)] bg-cyan-500/10 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay" />
      </div>

      <div className="max-w-7xl mx-auto px-[clamp(1rem,3vw,1.5rem)] relative z-10">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-[clamp(4rem,8vw,8rem)]">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="inline-flex items-center gap-[clamp(0.25rem,0.5vw,0.5rem)] px-[clamp(0.75rem,1.5vw,1.25rem)] py-[clamp(0.25rem,0.5vw,0.5rem)] rounded-full bg-white/5 border border-white/10 text-cyan-300 text-[clamp(0.6rem,1vw,0.875rem)] mb-[clamp(1rem,2vw,2rem)] shadow-[0_0_20px_rgba(34,211,238,0.05)] backdrop-blur-md"
          >
            <span className="font-medium tracking-wide uppercase">Effortless Workflow</span>
          </motion.div>
          <motion.h2 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1, duration: 0.7, ease: "easeOut" }}
            className="font-heading text-[clamp(2.5rem,6vw,5rem)] font-medium tracking-tighter mb-[clamp(1rem,2vw,1.5rem)] text-white leading-[1.1]"
          >
            Three steps to <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-cyan-400 to-violet-400 bg-[length:200%_auto] animate-gradient">Perfection</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.7, ease: "easeOut" }}
            className="text-[clamp(1rem,1.5vw,1.25rem)] text-zinc-400 font-light leading-relaxed"
          >
            No complex prompting. No lighting setups. Just upload and let our deterministic AI engine do the heavy lifting.
          </motion.p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-[clamp(2rem,4vw,3rem)] relative">
          
          {/* Connecting Line (Desktop Only) */}
          <div className="hidden md:block absolute top-[clamp(3rem,6vw,4.5rem)] left-[15%] right-[15%] h-[2px] bg-white/5 z-0">
            <motion.div 
              className="absolute inset-0 bg-gradient-to-r from-emerald-400 via-cyan-400 to-violet-400"
              initial={{ scaleX: 0, transformOrigin: "left" }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.5, delay: 0.5, ease: "easeInOut" }}
            />
          </div>

          {steps.map((step, index) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: index * 0.2 + 0.3, ease: "easeOut" }}
              className="relative z-10 flex flex-col items-center text-center group"
            >
              {/* Icon Container */}
              <div className="relative mb-[clamp(2rem,4vw,3rem)]">
                {/* Outer Glow */}
                <div className={`absolute inset-0 ${step.glowColor} blur-2xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
                
                {/* Number Badge */}
                <div className="absolute -top-[clamp(0.5rem,1vw,1rem)] -right-[clamp(0.5rem,1vw,1rem)] w-[clamp(2rem,4vw,3rem)] h-[clamp(2rem,4vw,3rem)] rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center font-mono text-[clamp(0.875rem,1.5vw,1.25rem)] text-white shadow-xl z-20 group-hover:border-white/30 transition-colors duration-300">
                  {step.number}
                </div>

                {/* Main Icon Circle */}
                <div className="relative w-[clamp(6rem,12vw,9rem)] h-[clamp(6rem,12vw,9rem)] rounded-[clamp(1.5rem,3vw,2.5rem)] bg-zinc-900/80 border border-white/10 backdrop-blur-xl flex items-center justify-center shadow-[0_0_40px_rgba(0,0,0,0.5)] group-hover:border-white/20 group-hover:-translate-y-2 transition-all duration-500 overflow-hidden">
                  <div className={`absolute inset-0 bg-gradient-to-br ${step.color} opacity-10 group-hover:opacity-20 transition-opacity duration-500`} />
                  <step.icon className={`w-[clamp(2.5rem,5vw,4rem)] h-[clamp(2.5rem,5vw,4rem)] ${step.iconColor} relative z-10 group-hover:scale-110 transition-transform duration-500`} />
                </div>
              </div>

              {/* Text Content */}
              <h3 className="font-heading text-[clamp(1.5rem,3vw,2rem)] font-medium text-white mb-[clamp(0.75rem,1.5vw,1rem)] group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-zinc-400 transition-all duration-300">
                {step.title}
              </h3>
              <p className="text-[clamp(0.875rem,1.5vw,1.125rem)] text-zinc-400 leading-relaxed font-light max-w-sm">
                {step.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
