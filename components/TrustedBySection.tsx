'use client';

import { motion } from 'motion/react';

const brands = [
  {
    name: 'Shopify',
    logo: 'https://cdn.worldvectorlogo.com/logos/shopify-2.svg',
    height: 'clamp(1.5rem, 3vw, 2.25rem)',
  },
  {
    name: 'Amazon',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/f/fa/Amazon_logo_white.svg',
    height: 'clamp(1.25rem, 2.5vw, 1.875rem)',
  },
  {
    name: 'Etsy',
    logo: 'https://cdn.worldvectorlogo.com/logos/etsy.svg',
    height: 'clamp(1.5rem, 3vw, 2rem)',
  },
  {
    name: 'Fiverr',
    logo: 'https://cdn.worldvectorlogo.com/logos/fiverr-1.svg',
    height: 'clamp(1.5rem, 3vw, 2.25rem)',
    className: 'dark:invert',
  },
  {
    name: 'Notion',
    logo: 'https://cdn.worldvectorlogo.com/logos/notion-2.svg',
    height: 'clamp(1.5rem, 3vw, 2rem)',
    className: 'dark:invert',
  },
  {
    name: 'Whop',
    logo: 'https://cdn.brandfetch.io/whop.com/logo',
    height: 'clamp(1.5rem, 3vw, 2rem)',
  },
];

export function TrustedBySection() {
  return (
    <section className="relative w-full py-[clamp(3rem,6vw,6rem)] overflow-hidden bg-[#030303] border-y border-white/5">
      {/* Subtle Background Glow */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[clamp(20rem,50vw,50rem)] h-[clamp(5rem,10vw,10rem)] bg-emerald-500/5 blur-[80px] rounded-full" />
      </div>

      <div className="max-w-7xl mx-auto px-[clamp(1rem,3vw,1.5rem)] text-center relative z-10">
        
        {/* Heading Group */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          viewport={{ once: true }}
          className="mb-[clamp(2rem,4vw,4rem)] text-center"
        >
          <h2 className="font-heading text-[clamp(1.25rem,2.5vw,2rem)] font-medium mb-[clamp(0.25rem,0.5vw,0.5rem)] text-white/90">
            Trusted by Modern Commerce
          </h2>
          <p className="text-[clamp(0.6rem,1vw,0.75rem)] text-zinc-500 uppercase tracking-[0.2em]">
            Powering next-generation storefronts
          </p>
        </motion.div>

        {/* Logo Marquee Container */}
        <div className="relative w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_15%,black_85%,transparent)] py-[clamp(1rem,2vw,2rem)]">
          <motion.div 
            className="flex items-center gap-[clamp(3rem,8vw,8rem)] w-max"
            animate={{ x: "-50%" }}
            transition={{ 
              duration: 30, 
              ease: "linear", 
              repeat: Infinity 
            }}
          >
            {[...brands, ...brands, ...brands].map((brand, index) => (
              <div
                key={`${brand.name}-${index}`}
                className="relative flex items-center justify-center opacity-40 hover:opacity-100 transition-all duration-500 group cursor-pointer"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={brand.logo}
                  alt={brand.name}
                  className={`w-auto object-contain transition-all duration-500
                    grayscale brightness-200 contrast-0 group-hover:grayscale-0 group-hover:brightness-100 group-hover:contrast-100
                    ${brand.className || ''}
                  `}
                  style={{ height: brand.height }}
                />
                {/* Hover Glow */}
                <div className="absolute inset-0 bg-white/5 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
