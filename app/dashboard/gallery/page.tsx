'use client';

import { Download, Trash2, Maximize2, Zap, Share2, RefreshCw, ImageOff } from 'lucide-react';
import Image from 'next/image';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { authFetch } from '@/lib/auth-fetch';

interface Generation {
  id: string;
  image_url: string;
  prompt: string;
  preset: string;
  resolution: string;
  quality_level: string;
  credits_used: number;
  processing_time_ms: number;
  status: string;
  created_at: string;
}

type SortOrder = 'recent' | 'oldest';
type FilterTab = 'all' | 'completed' | 'failed';

export default function GalleryPage() {
  const queryClient = useQueryClient();
  const [sortOrder, setSortOrder] = useState<SortOrder>('recent');
  const [filterTab, setFilterTab] = useState<FilterTab>('all');

  // ── Fetch real gallery data from Supabase via API ──────────────────────────
  const { data: generations, isLoading, error, refetch } = useQuery<Generation[]>({
    queryKey: ['gallery', sortOrder, filterTab],
    queryFn: async () => {
      const params = new URLSearchParams({ sort: sortOrder, filter: filterTab });
      const res = await authFetch(`/api/gallery?${params}`);
      if (!res.ok) throw new Error('Failed to fetch gallery');
      return res.json();
    },
    staleTime: 30 * 1000, // 30 seconds
    retry: 2,
  });

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this generation? This cannot be undone.')) return;
    try {
      await authFetch(`/api/gallery/${id}`, { method: 'DELETE' });
      queryClient.invalidateQueries({ queryKey: ['gallery'] });
    } catch (_) {}
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const isEmpty = !isLoading && (!generations || generations.length === 0);

  return (
    <div className="flex flex-col min-h-full">
      <div className="px-4 md:px-8 pb-32">
        <div className="max-w-[2400px] mx-auto">

          {/* Controls / Filter Bar */}
          <div className="flex items-center justify-between mb-8 pt-4 md:pt-0 pb-6 border-b border-white/5">
            <div className="flex items-center gap-6 lg:gap-10">
              {(['all', 'completed', 'failed'] as FilterTab[]).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFilterTab(tab)}
                  className={`text-sm font-medium pb-1.5 transition-all capitalize ${
                    filterTab === tab
                      ? 'text-emerald-400 border-b-2 border-emerald-400'
                      : 'text-white/30 hover:text-white'
                  }`}
                >
                  {tab === 'all' ? 'All Generations' : tab}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => refetch()}
                disabled={isLoading}
                className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white/40 hover:text-white transition-all"
                title="Refresh"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
              <div className="hidden sm:flex items-center gap-2 text-white/30 text-[10px] uppercase tracking-widest font-bold">
                Sort by:
              </div>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                className="bg-white/5 border border-white/10 text-white text-xs font-medium rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all cursor-pointer"
              >
                <option value="recent">Most Recent</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="columns-2 sm:columns-3 md:columns-4 lg:columns-5 2xl:columns-7 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="break-inside-avoid mb-4 bg-white/[0.03] rounded-2xl animate-pulse"
                  style={{ aspectRatio: `1 / ${0.7 + Math.random() * 0.8}` }}
                />
              ))}
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="flex flex-col items-center gap-4 py-20 text-center">
              <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                <ImageOff className="w-7 h-7 text-red-400" />
              </div>
              <div>
                <p className="text-white/60 font-medium">Failed to load gallery</p>
                <button onClick={() => refetch()} className="text-emerald-400 text-sm mt-2 hover:text-emerald-300">
                  Retry
                </button>
              </div>
            </div>
          )}

          {/* Empty State */}
          {isEmpty && !error && (
            <div className="flex flex-col items-center gap-5 py-24 text-center max-w-sm mx-auto">
              <div className="w-20 h-20 rounded-3xl bg-white/[0.03] border border-white/5 flex items-center justify-center">
                <ImageOff className="w-8 h-8 text-white/20" />
              </div>
              <div>
                <h3 className="text-white/70 font-medium mb-2">No generations yet</h3>
                <p className="text-white/30 text-sm">
                  Upload a product image and select a style preset to create your first AI-generated result.
                </p>
              </div>
              <a
                href="/dashboard/generate"
                className="px-5 py-2.5 bg-emerald-400 text-black font-bold text-sm rounded-xl hover:bg-emerald-300 transition-colors"
              >
                Start Generating
              </a>
            </div>
          )}

          {/* Masonry Grid — Real Data */}
          {generations && generations.length > 0 && (
            <div className="columns-2 sm:columns-3 md:columns-4 lg:columns-5 2xl:columns-7 gap-4">
              {generations.map((gen) => (
                <div
                  key={gen.id}
                  className="break-inside-avoid mb-4 group relative bg-[#0a0a0a] rounded-2xl overflow-hidden border border-white/[0.08] hover:border-emerald-500/30 transition-all duration-500"
                >
                  {gen.status === 'completed' && gen.image_url ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={gen.image_url}
                        alt={gen.prompt}
                        className="w-full h-auto block"
                        loading="lazy"
                      />

                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-500 flex flex-col justify-between p-4">
                        <div className="flex justify-end gap-2 transform -translate-y-2 group-hover:translate-y-0 transition-transform duration-500 delay-75">
                          <button className="p-2 bg-black/40 hover:bg-black/60 backdrop-blur-xl border border-white/10 rounded-xl text-white/80 hover:text-white transition-all">
                            <Maximize2 className="w-3.5 h-3.5" />
                          </button>
                          <button className="p-2 bg-black/40 hover:bg-black/60 backdrop-blur-xl border border-white/10 rounded-xl text-white/80 hover:text-white transition-all">
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500 delay-100 space-y-3">
                          <div>
                            <p className="text-xs font-medium text-white/90 line-clamp-2">{gen.prompt}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[10px] text-white/40">{formatDate(gen.created_at)}</span>
                              <span className="text-white/20">·</span>
                              <span className="text-[10px] text-emerald-400/80 font-bold uppercase">{gen.quality_level}</span>
                              {gen.credits_used > 0 && (
                                <>
                                  <span className="text-white/20">·</span>
                                  <div className="flex items-center gap-0.5">
                                    <Zap className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                                    <span className="text-[10px] text-amber-400">{gen.credits_used}</span>
                                  </div>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <a
                              href={gen.image_url}
                              download
                              onClick={(e) => e.stopPropagation()}
                              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-white hover:bg-emerald-400 text-black text-[11px] font-black rounded-xl transition-all duration-300 uppercase tracking-wide"
                            >
                              <Download className="w-3 h-3" />
                              Save Asset
                            </a>
                            <button
                              onClick={() => handleDelete(gen.id)}
                              className="p-2.5 bg-white/10 hover:bg-red-500/20 text-white/80 hover:text-red-400 backdrop-blur-xl rounded-xl transition-all border border-white/10 hover:border-red-500/30"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    // Failed/pending generation placeholder
                    <div className="aspect-square flex items-center justify-center bg-white/[0.02]">
                      <div className="text-center p-4">
                        <ImageOff className="w-6 h-6 text-white/20 mx-auto mb-2" />
                        <p className="text-[10px] text-white/20 capitalize">{gen.status}</p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
