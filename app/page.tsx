import { ImageComparison } from '@/components/ImageComparison';
import { Sparkles, ArrowRight } from 'lucide-react';
import { TrustedBySection } from '@/components/TrustedBySection';
import { HowItWorksSection } from '@/components/HowItWorksSection';
import { ProcessSection } from '@/components/ProcessSection';
import { FeaturesBento } from '@/components/FeaturesBento';
import { PresetsShowcase } from '@/components/PresetsShowcase';
import { TestimonialsSection } from '@/components/TestimonialsSection';
import { PerformanceMetrics } from '@/components/PerformanceMetrics';
import { CtaSection } from '@/components/CtaSection';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import Link from 'next/link';

export default function Page() {
  return (
    <main className="min-h-screen hero-section text-white font-sans selection:bg-emerald-500/30 flex flex-col relative bg-[#030303]">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Emerald and Cyan Gradient Effects */}
        <div className="absolute top-[-10%] left-[15%] w-[clamp(30rem,60vw,60rem)] h-[clamp(20rem,40vw,40rem)] bg-emerald-500/20 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute top-[5%] right-[15%] w-[clamp(30rem,60vw,60rem)] h-[clamp(20rem,40vw,40rem)] bg-cyan-500/20 blur-[120px] rounded-full mix-blend-screen" />
        {/* Noise Texture Overlay */}
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay" />
      </div>

      {/* Navigation Bar */}
      <Navbar />

      {/* Hero Content */}
      <div className="relative z-10 flex-grow flex flex-col items-center justify-center px-[clamp(1rem,3vw,2rem)] pt-[clamp(8rem,15vw,12rem)] pb-[clamp(4rem,8vw,6rem)] text-center">

        <div className="inline-flex items-center gap-[clamp(0.25rem,0.5vw,0.5rem)] px-[clamp(0.75rem,1.5vw,1.25rem)] py-[clamp(0.25rem,0.5vw,0.5rem)] rounded-full bg-white/5 border border-white/10 text-emerald-300 text-[clamp(0.6rem,1vw,0.875rem)] mb-[clamp(1.5rem,3vw,2rem)] shadow-[0_0_20px_rgba(52,211,153,0.1)] backdrop-blur-md">
          <Sparkles className="w-[clamp(0.75rem,1.2vw,1rem)] h-[clamp(0.75rem,1.2vw,1rem)] text-emerald-400" />
          <span className="font-medium tracking-wide uppercase">AI-Powered Product Imagery</span>
        </div>

        <h1 className="font-heading text-[clamp(3rem,8vw,7rem)] font-medium tracking-tighter mb-[clamp(1rem,2vw,1.5rem)] text-white leading-[1.05] max-w-5xl mx-auto">
          Studio Quality. <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-cyan-400 to-emerald-400 bg-[length:200%_auto] animate-gradient">Zero Effort.</span>
        </h1>

        <p className="text-[clamp(1rem,2vw,1.5rem)] text-zinc-400 font-light max-w-2xl mx-auto leading-relaxed mb-[clamp(2rem,4vw,3rem)]">
          Transform raw product photos into high-converting, professional assets in seconds. No prompting required. Just select a preset and generate.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-[clamp(1rem,2vw,1.5rem)] mb-[clamp(4rem,8vw,6rem)]">
          <Link href="/signup" className="group relative no-underline inline-flex items-center justify-center gap-[clamp(0.5rem,1vw,0.75rem)] px-[clamp(1.5rem,3vw,2.5rem)] py-[clamp(0.75rem,1.5vw,1.25rem)] bg-white text-black rounded-full font-medium text-[clamp(0.875rem,1.2vw,1.125rem)] overflow-hidden transition-all duration-300 hover:shadow-[0_0_40px_rgba(255,255,255,0.3)] hover:scale-105 active:scale-95">
            <span className="relative z-10">Start Generating</span>
            <ArrowRight className="relative z-10 w-[clamp(1rem,1.5vw,1.25rem)] h-[clamp(1rem,1.5vw,1.25rem)] group-hover:translate-x-1 transition-transform duration-300" />
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-cyan-400 opacity-0 group-hover:opacity-20 transition-opacity duration-300" />
          </Link>
          <Link href="/dashboard/presets" className="no-underline inline-flex items-center justify-center px-[clamp(1.5rem,3vw,2.5rem)] py-[clamp(0.75rem,1.5vw,1.25rem)] bg-white/5 text-white rounded-full font-medium text-[clamp(0.875rem,1.2vw,1.125rem)] border border-white/10 transition-all duration-300 hover:bg-white/10 hover:border-white/20">
            View Presets
          </Link>
        </div>

        {/* Image Comparison Component */}
        <div className="w-full max-w-6xl mx-auto px-[clamp(1rem,3vw,2rem)]">
          <ImageComparison
            beforeImage="/images/before-hero.jpg"
            afterImage="/images/after-hero.jpg"
          />
        </div>
      </div>

      {/* Trusted By Section */}
      <TrustedBySection />

      {/* New Sections */}
      <HowItWorksSection />
      <ProcessSection />
      <FeaturesBento />
      <PresetsShowcase />
      <TestimonialsSection />
      <PerformanceMetrics />
      <CtaSection />

      <Footer />
    </main>
  );
}
