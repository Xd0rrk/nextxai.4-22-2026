'use client';

import { useState, useEffect, useCallback } from 'react';
import { ArrowRight, AlertCircle, Crown, Search, RefreshCw, Layers, Sparkles } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { authFetch } from '@/lib/auth-fetch';
import { useUserData } from '@/lib/hooks/use-user-data';

interface Preset {
  id:          string;
  name:        string;
  slug:        string;
  category:    'standard' | 'enhanced' | 'advanced' | 'premium';
  description: string | null;
  thumb_url:   string | null;
  sort_order:  number;
}

const CATEGORY_LABELS: Record<string, string> = {
  standard: 'Standard',
  enhanced: 'Enhanced',
  advanced: 'Advanced',
  premium:  'Premium',
};

const CATEGORY_COLORS: Record<string, string> = {
  standard: 'text-white/60 bg-white/5 border border-white/10',
  enhanced: 'text-blue-400  bg-blue-500/10  border border-blue-400/20',
  advanced: 'text-purple-400 bg-purple-500/10 border border-purple-400/20',
  premium:  'text-amber-400 bg-amber-500/10 border border-amber-400/20',
};

const CATEGORY_GLOW: Record<string, string> = {
  standard: '',
  enhanced: 'group-hover:shadow-[0_0_20px_rgba(59,130,246,0.15)]',
  advanced: 'group-hover:shadow-[0_0_20px_rgba(168,85,247,0.15)]',
  premium:  'group-hover:shadow-[0_0_20px_rgba(251,191,36,0.15)]',
};

const CATEGORY_FILTERS = ['all', 'standard', 'enhanced', 'advanced', 'premium'] as const;

// ─── Skeleton Card ───────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="rounded-2xl overflow-hidden bg-white/[0.02] border border-white/5 animate-pulse">
      <div className="aspect-[4/5] bg-white/[0.04]" />
      <div className="p-3 space-y-2">
        <div className="h-3.5 bg-white/[0.06] rounded-md w-3/4" />
        <div className="h-2.5 bg-white/[0.04] rounded-md w-1/2" />
      </div>
    </div>
  );
}

export default function PresetsPage() {
  const [presets, setPresets]   = useState<Preset[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [filter, setFilter]     = useState<string>('all');
  const [search, setSearch]     = useState('');
  const { data: userData }      = useUserData();

  // Guard against loading state — userData undefined means still fetching
  const isPaidUser = userData !== undefined && userData?.plan !== 'free';

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res  = await authFetch('/api/presets');
      const data = await res.json();
      if (res.ok && Array.isArray(data.presets)) {
        setPresets(data.presets);
      } else {
        setError('Failed to load presets. Please try again.');
      }
    } catch {
      setError('Network error. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Filtered list ────────────────────────────────────────────────────────
  const filtered = presets.filter(p => {
    const matchCategory = filter === 'all' || p.category === filter;
    const matchSearch   = search === '' ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.description ?? '').toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

  // ── Per-category counts for filter badges ─────────────────────────────────
  const countByCategory = presets.reduce<Record<string, number>>((acc, p) => {
    acc[p.category] = (acc[p.category] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="p-6 md:p-8 pb-24 max-w-7xl mx-auto w-full">

      {/* ── Header ── */}
      <div className="mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-white/40 text-xs font-semibold uppercase tracking-widest mb-4">
          <Layers className="w-3 h-3" />
          Style Library
        </div>
        <h1 className="text-4xl md:text-5xl font-display font-medium tracking-tight mb-3 text-white">
          Style Presets
        </h1>
        <p className="text-white/40 text-base max-w-xl leading-relaxed">
          Each preset is a curated photography style. Select one, upload your product,
          and our AI will transform it into a professional studio image.
        </p>
      </div>

      {/* ── Search + Filter Bar ── */}
      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25" />
          <input
            type="text"
            placeholder="Search presets…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white/[0.03] border border-white/8 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-white/20 focus:bg-white/[0.04] transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/60 transition-colors"
              aria-label="Clear search"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Category filter pills */}
        <div className="flex gap-2 flex-wrap">
          {CATEGORY_FILTERS.map((cat) => {
            const count = cat === 'all' ? presets.length : (countByCategory[cat] ?? 0);
            const isActive = filter === cat;
            return (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium capitalize transition-all border ${
                  isActive
                    ? 'bg-emerald-400/10 border-emerald-400/40 text-emerald-400'
                    : 'bg-white/[0.02] border-white/8 text-white/40 hover:border-white/20 hover:text-white/70 hover:bg-white/[0.04]'
                }`}
              >
                {cat === 'all' ? 'All' : CATEGORY_LABELS[cat]}
                {!loading && count > 0 && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                    isActive ? 'bg-emerald-400/20 text-emerald-300' : 'bg-white/5 text-white/30'
                  }`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Loading skeleton ── */}
      {loading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}

      {/* ── Error state ── */}
      {error && !loading && (
        <div className="flex flex-col items-center gap-4 py-20 text-center">
          <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
            <AlertCircle className="w-6 h-6 text-red-400" />
          </div>
          <div>
            <p className="text-red-400 font-semibold text-base mb-1">Failed to load presets</p>
            <p className="text-white/30 text-sm max-w-xs">{error}</p>
          </div>
          <button
            onClick={load}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white/70 hover:text-white text-sm font-medium rounded-xl transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </button>
        </div>
      )}

      {/* ── Presets Grid ── */}
      {!loading && !error && (
        <>
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-4 py-20 text-center">
              <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/8 flex items-center justify-center">
                <Search className="w-6 h-6 text-white/20" />
              </div>
              <div>
                <p className="text-white/50 font-semibold text-base mb-1">No presets found</p>
                <p className="text-white/25 text-sm">
                  {search ? `No results for "${search}"` : `No ${filter !== 'all' ? CATEGORY_LABELS[filter] : ''} presets available`}
                </p>
              </div>
              {(search || filter !== 'all') && (
                <button
                  onClick={() => { setSearch(''); setFilter('all'); }}
                  className="text-emerald-400 hover:text-emerald-300 text-sm font-medium transition-colors"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              {filtered.map((preset, idx) => {
                const isLocked = !isPaidUser && preset.category === 'premium';
                return (
                  <div
                    key={preset.id}
                    className={`group relative rounded-2xl overflow-hidden bg-white/[0.02] border border-white/5 hover:border-white/15 transition-all duration-300 ${CATEGORY_GLOW[preset.category]}`}
                    style={{ animationDelay: `${idx * 30}ms` }}
                  >
                    {/* Thumbnail */}
                    <div className="relative aspect-[4/5] overflow-hidden">
                      {preset.thumb_url ? (
                        <Image
                          src={preset.thumb_url}
                          alt={preset.name}
                          fill
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                          unoptimized
                        />
                      ) : (
                        <div className="absolute inset-0 bg-white/[0.03] flex items-center justify-center">
                          <Sparkles className="w-6 h-6 text-white/10" />
                        </div>
                      )}

                      {/* Gradient overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-60 group-hover:opacity-100 transition-opacity duration-300" />

                      {/* Category Badge */}
                      <div className="absolute top-2 left-2">
                        <span className={`text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-md backdrop-blur-sm ${CATEGORY_COLORS[preset.category]}`}>
                          {CATEGORY_LABELS[preset.category]}
                        </span>
                      </div>

                      {/* Premium lock icon */}
                      {isLocked && (
                        <div className="absolute top-2 right-2 w-6 h-6 bg-black/60 backdrop-blur-sm rounded-md border border-amber-400/20 flex items-center justify-center">
                          <Crown className="w-3 h-3 text-amber-400" />
                        </div>
                      )}

                      {/* Hover CTA */}
                      <div className="absolute inset-0 flex items-end p-2.5 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-1 group-hover:translate-y-0">
                        <Link
                          href={isLocked
                            ? '/dashboard/billing'
                            : `/dashboard/presets/${preset.id}`}
                          className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all backdrop-blur-sm ${
                            isLocked
                              ? 'bg-amber-400/90 text-black hover:bg-amber-300'
                              : 'bg-emerald-400/90 text-black hover:bg-emerald-300'
                          }`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isLocked ? (
                            <>
                              <Crown className="w-3 h-3" />
                              Upgrade to Use
                            </>
                          ) : (
                            <>
                              Use Preset
                              <ArrowRight className="w-3 h-3" />
                            </>
                          )}
                        </Link>
                      </div>
                    </div>

                    {/* Info */}
                    <div className="p-3">
                      <p className="text-sm font-semibold text-white truncate leading-tight">
                        {preset.name}
                      </p>
                      {preset.description && (
                        <p className="text-[11px] text-white/35 mt-0.5 line-clamp-2 leading-snug">
                          {preset.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── Footer Summary ── */}
          {filtered.length > 0 && (
            <div className="mt-12 flex items-center justify-center pt-8 border-t border-white/5">
              <p className="text-white/25 text-sm">
                Showing{' '}
                <span className="text-white/50 font-semibold">{filtered.length}</span>
                {' '}preset{filtered.length !== 1 ? 's' : ''}
                {filter !== 'all' && ` · ${CATEGORY_LABELS[filter]}`}
                {search && ` · "${search}"`}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
