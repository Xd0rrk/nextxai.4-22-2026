'use client';

import { motion } from 'motion/react';
import { Star, Quote } from 'lucide-react';

const testimonials = [
  {
    name: 'Sarah Jenkins',
    role: 'E-commerce Founder',
    image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80',
    quote: 'NexTxAi completely transformed our storefront. We went from spending thousands on photoshoots to generating perfect lifestyle images in seconds.',
  },
  {
    name: 'Marcus Thompson',
    role: 'Creative Director',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80',
    quote: 'The quality is indistinguishable from a real studio setup. The "Dark Luxury" preset is our go-to for premium products. Absolutely mind-blowing.',
  },
  {
    name: 'Elena Rodriguez',
    role: 'Marketing Manager',
    image: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80',
    quote: 'Zero prompting is a game-changer. My team doesn\'t need to learn complex AI tools; they just click and get results. It saves us hours every week.',
  },
  {
    name: 'David Kim',
    role: 'Shopify Merchant',
    image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80',
    quote: 'Our conversion rate jumped 34% after updating our product catalog with NexTxAi generated backgrounds. The ROI was immediate.',
  },
  {
    name: 'Chloe Martin',
    role: 'Brand Designer',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80',
    quote: 'The lighting consistency across different products is incredible. It looks like everything was shot on the exact same day by a professional.',
  },
  {
    name: 'James Wilson',
    role: 'Agency Owner',
    image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80',
    quote: 'We use this for all our client mockups now. The speed at which we can iterate on visual concepts has completely changed our workflow.',
  },
  {
    name: 'Alex Chen',
    role: 'E-commerce Director',
    image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80',
    quote: 'The ROI was apparent within the first week. We replaced our entire product photography pipeline with NexTxAi and never looked back.',
  },
  {
    name: 'Samantha Lee',
    role: 'Creative Lead',
    image: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80',
    quote: 'I was skeptical about AI replacing our studio shoots, but the lighting accuracy and texture preservation are simply unmatched.',
  }
];

// Split into two rows for the double marquee effect
const row1 = [...testimonials.slice(0, 4), ...testimonials.slice(0, 4)];
const row2 = [...testimonials.slice(4, 8), ...testimonials.slice(4, 8)];

function TestimonialCard({ testimonial }: { testimonial: typeof testimonials[0] }) {
  return (
    <div className="group relative w-[clamp(20rem,40vw,28rem)] p-[clamp(1.5rem,3vw,2rem)] rounded-[clamp(1rem,2vw,1.5rem)] bg-gradient-to-b from-zinc-900/80 to-zinc-950/90 border border-white/5 backdrop-blur-xl shrink-0 transition-all duration-500 hover:border-emerald-500/30 hover:shadow-[0_0_40px_rgba(52,211,153,0.1)] hover:-translate-y-1 flex flex-col justify-between overflow-hidden">
      {/* Large Background Quote Mark */}
      <div className="absolute -top-[clamp(1rem,2vw,2rem)] -right-[clamp(1rem,2vw,2rem)] text-[clamp(6rem,12vw,10rem)] leading-none text-white/[0.02] font-serif group-hover:text-emerald-500/[0.05] transition-colors duration-500 select-none pointer-events-none">
        &quot;
      </div>

      <div className="relative z-10 mb-[clamp(1.5rem,3vw,2rem)]">
        <div className="flex gap-[clamp(0.25rem,0.5vw,0.5rem)] mb-[clamp(1rem,2vw,1.5rem)]">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className="w-[clamp(0.875rem,1.5vw,1.25rem)] h-[clamp(0.875rem,1.5vw,1.25rem)] text-emerald-400 fill-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
          ))}
        </div>
        <p className="text-[clamp(0.875rem,1.5vw,1.125rem)] text-zinc-300 leading-relaxed font-light">
          &quot;{testimonial.quote}&quot;
        </p>
      </div>

      <div className="relative z-10 flex items-center gap-[clamp(0.75rem,1.5vw,1rem)] mt-auto pt-[clamp(1rem,2vw,1.5rem)] border-t border-white/10 group-hover:border-white/20 transition-colors duration-500">
        <div className="relative">
          {/* Avatar Glow */}
          <div className="absolute inset-0 bg-emerald-500/40 blur-md rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={testimonial.image}
            alt={testimonial.name}
            className="relative w-[clamp(2.5rem,5vw,3.5rem)] h-[clamp(2.5rem,5vw,3.5rem)] rounded-full object-cover border border-white/20 group-hover:border-emerald-400/50 transition-colors duration-500"
          />
        </div>
        <div>
          <h4 className="text-white font-medium text-[clamp(0.875rem,1.5vw,1rem)] group-hover:text-emerald-300 transition-colors duration-500">{testimonial.name}</h4>
          <p className="text-zinc-500 text-[clamp(0.7rem,1.2vw,0.875rem)]">{testimonial.role}</p>
        </div>
      </div>
    </div>
  );
}

export function TestimonialsSection() {
  return (
    <section className="py-[clamp(5rem,12vw,12rem)] relative z-10 bg-[#030303] overflow-hidden border-t border-white/5">
      {/* Background Elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[clamp(40rem,80vw,80rem)] h-[clamp(20rem,40vw,40rem)] bg-emerald-500/5 blur-[150px] rounded-full" />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay" />
      </div>

      <div className="max-w-7xl mx-auto px-[clamp(1rem,3vw,1.5rem)] relative z-10 mb-[clamp(4rem,8vw,6rem)]">
        <div className="text-center max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="inline-flex items-center gap-[clamp(0.25rem,0.5vw,0.5rem)] px-[clamp(0.75rem,1.5vw,1.25rem)] py-[clamp(0.25rem,0.5vw,0.5rem)] rounded-full bg-white/5 border border-white/10 text-emerald-300 text-[clamp(0.6rem,1vw,0.875rem)] mb-[clamp(1.5rem,3vw,2rem)] shadow-[0_0_20px_rgba(52,211,153,0.05)] backdrop-blur-md"
          >
            <Star className="w-[clamp(0.75rem,1.5vw,1rem)] h-[clamp(0.75rem,1.5vw,1rem)] text-emerald-400 fill-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            <span className="font-medium tracking-wide uppercase">Success Stories</span>
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1, duration: 0.7, ease: "easeOut" }}
            className="font-heading text-[clamp(2.5rem,6vw,5rem)] font-medium tracking-tighter mb-[clamp(1rem,2vw,1.5rem)] text-white leading-[1.1]"
          >
            Trusted by top <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-cyan-400 to-emerald-400 bg-[length:200%_auto] animate-gradient">Creators & Brands</span>
          </motion.h2>
        </div>
      </div>

      {/* Double Marquee Container */}
      <div className="relative w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_15%,black_85%,transparent)] flex flex-col gap-[clamp(1rem,2vw,2rem)]">

        {/* Track 1: Moves Left */}
        <motion.div
          className="flex gap-[clamp(1rem,2vw,2rem)] w-max px-[clamp(1rem,2vw,2rem)]"
          animate={{ x: ["0%", "-50%"] }}
          transition={{
            duration: 40,
            ease: "linear",
            repeat: Infinity
          }}
        >
          {row1.map((testimonial, index) => (
            <TestimonialCard key={`row1-${testimonial.name}-${index}`} testimonial={testimonial} />
          ))}
        </motion.div>

        {/* Track 2: Moves Right */}
        <motion.div
          className="flex gap-[clamp(1rem,2vw,2rem)] w-max px-[clamp(1rem,2vw,2rem)]"
          animate={{ x: ["-50%", "0%"] }}
          transition={{
            duration: 45, // Slightly different speed for parallax feel
            ease: "linear",
            repeat: Infinity
          }}
        >
          {row2.map((testimonial, index) => (
            <TestimonialCard key={`row2-${testimonial.name}-${index}`} testimonial={testimonial} />
          ))}
        </motion.div>

      </div>
    </section>
  );
}
