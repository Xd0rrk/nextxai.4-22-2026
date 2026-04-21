import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import PricingSection from '@/components/ui/pricing-card';

export default function PricingPage() {
  return (
    <main className="min-h-screen text-white font-sans selection:bg-emerald-500/30 flex flex-col relative bg-[#030303]">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[15%] w-[clamp(30rem,60vw,60rem)] h-[clamp(20rem,40vw,40rem)] bg-emerald-500/10 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute top-[5%] right-[15%] w-[clamp(30rem,60vw,60rem)] h-[clamp(20rem,40vw,40rem)] bg-cyan-500/10 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay" />
      </div>

      <Navbar />

      <div className="relative z-10 flex-grow pt-24 pb-12 flex flex-col items-center">
        <PricingSection />
      </div>
      
      <Footer />
    </main>
  );
}
