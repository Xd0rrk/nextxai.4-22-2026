'use client';

import { useState, useEffect, useRef } from 'react';

interface GeneratedImageProps {
  prompt: string;
  originalImage?: string | null;
  alt: string;
  className?: string;
  onLoad?: () => void;
  onError?: (error: Error) => void;
}

export function GeneratedImage({ prompt, alt, className, onLoad }: GeneratedImageProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const abortRef = useRef(false);

  useEffect(() => {
    abortRef.current = false;
    setLoading(true);

    const timer = setTimeout(() => {
      if (!abortRef.current) {
        // Use Unsplash images for mock generation
        const keywords = prompt.toLowerCase().includes('camera') ? 'camera,lens' : 
                         prompt.toLowerCase().includes('watch') ? 'watch,luxury' : 
                         prompt.toLowerCase().includes('bottle') ? 'bottle,minimalist' : 'product,studio';
        
        const mockUrl = `https://images.unsplash.com/photo-${Date.now()}?auto=format&fit=crop&q=80&w=800&q=80&sig=${Math.random()}`;
        
        // Fallback to stable high quality unsplash images for demo
        const stableUrls: Record<string, string> = {
          'camera': 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
          'bottle': 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
          'watch': 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=800&q=80'
        };

        const key = Object.keys(stableUrls).find(k => prompt.toLowerCase().includes(k)) || 'default';
        setImageUrl(stableUrls[key] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80');
        setLoading(false);
        onLoad?.();
      }
    }, 1500);

    return () => {
      abortRef.current = true;
      clearTimeout(timer);
    };
  }, [prompt, onLoad]);

  if (loading) {
    return (
      <div className={`flex items-center justify-center bg-white/5 animate-pulse ${className}`}>
        <div className="w-8 h-8 border-2 border-white/20 border-t-white/80 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={imageUrl || ''} alt={alt} className={className} />
  );
}
