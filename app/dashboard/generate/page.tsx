'use client';

import { useState, useRef, useCallback, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { 
  Upload, Sparkles, Zap, ArrowRight, X, ChevronDown,
  Loader2, Check, AlertCircle, Crown, Info
} from 'lucide-react';
import { useUserData } from '@/lib/hooks/use-user-data';
import { useQueryClient } from '@tanstack/react-query';
import { authFetch } from '@/lib/auth-fetch';

// ─── Preset Data ────────────────────────────────────────────────────────────
const PRESETS = [
  { id: 'studio-pro', name: 'Studio Pro', category: 'standard', thumb: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=400&q=80' },
  { id: 'marble-elegance', name: 'Marble Elegance', category: 'standard', thumb: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=400&q=80' },
  { id: 'sunset-golden', name: 'Sunset Golden', category: 'enhanced', thumb: 'https://images.unsplash.com/photo-1590736969955-71cc94801759?auto=format&fit=crop&w=400&q=80' },
  { id: 'outdoor-life', name: 'Outdoor Life', category: 'enhanced', thumb: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80' },
  { id: 'gradient-pop', name: 'Gradient Pop', category: 'enhanced', thumb: 'https://images.unsplash.com/photo-1628102491629-77858ab572cf?auto=format&fit=crop&w=400&q=80' },
  { id: 'ice-frost', name: 'Ice & Frost', category: 'advanced', thumb: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&q=80' },
  { id: 'minimalist', name: 'Minimalist', category: 'standard', thumb: 'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=400&q=80' },
  { id: 'vintage-film', name: 'Vintage Film', category: 'enhanced', thumb: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=400&q=80' },
  { id: 'botanical-garden', name: 'Botanical Garden', category: 'advanced', thumb: 'https://images.unsplash.com/photo-1585806950266-9de0669ab36d?auto=format&fit=crop&w=400&q=80' },
  { id: 'luxury-editorial', name: 'Luxury Editorial', category: 'premium', thumb: 'https://images.unsplash.com/photo-1511556532299-8f662fc26c06?auto=format&fit=crop&w=400&q=80' },
  { id: 'clean-white', name: 'Clean White', category: 'standard', thumb: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=400&q=80' },
  { id: 'dark-drama', name: 'Dark Drama', category: 'advanced', thumb: 'https://images.unsplash.com/photo-1549488344-1f9b8d2bd1f3?auto=format&fit=crop&w=400&q=80' },
];

// ─── Plan §9.1: Credit cost formula ─────────────────────────────────────────
const BASE_COSTS: Record<string, number> = { standard: 1, enhanced: 2, advanced: 3, premium: 5 };
const RES_MULTIPLIERS: Record<string, number> = { '1024x1024': 1.0, '2048x2048': 1.5, '4096x4096': 2.5 };

function calcCreditCost(preset: typeof PRESETS[0], resolution: string): number {
  const base = BASE_COSTS[preset.category] ?? 1;
  const mult = RES_MULTIPLIERS[resolution] ?? 1.0;
  return Math.ceil(base * mult);
}

// ─── Resolution Options ──────────────────────────────────────────────────────
const RESOLUTIONS = [
  { value: '1024x1024', label: 'Standard', sublabel: '1K · 1.0×', quality: 'standard' },
  { value: '2048x2048', label: 'High', sublabel: '2K · 1.5×', quality: 'hd' },
  { value: '4096x4096', label: 'Ultra', sublabel: '4K · 2.5×', quality: 'ultra' },
];

type GenerationStatus = 'idle' | 'generating' | 'completed' | 'failed';

export default function GeneratePage() {
  return (
    <Suspense fallback={<div className="p-8 text-white/40">Loading generator...</div>}>
      <GenerateContent />
    </Suspense>
  );
}

function GenerateContent() {
  const { data: userData } = useUserData();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  // ── State ──────────────────────────────────────────────────────────────────
  const [selectedPreset, setSelectedPreset] = useState<typeof PRESETS[0] | null>(null);
  const [selectedResolution, setSelectedResolution] = useState('1024x1024');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [status, setStatus] = useState<GenerationStatus>('idle');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [generationId, setGenerationId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Parse preset from URL
  useEffect(() => {
    const presetName = searchParams.get('preset');
    if (presetName) {
      const match = PRESETS.find(p => p.name === presetName || p.id === presetName);
      if (match) setSelectedPreset(match);
    }
  }, [searchParams]);

  const isPaidUser = userData?.plan !== 'free' && userData?.plan !== undefined;
  const creditsRemaining = isPaidUser 
    ? Math.max(0, (userData?.credits_limit ?? 0) - (userData?.credits_used ?? 0))
    : 0;
  const creditCost = selectedPreset ? calcCreditCost(selectedPreset, selectedResolution) : 0;
  const isHighCost = creditCost >= 4;

  // ── Cleanup polling on unmount ─────────────────────────────────────────────
  useEffect(() => {
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  // ── File upload handlers ───────────────────────────────────────────────────
  const handleFileChange = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    setUploadedFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setUploadedImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileChange(file);
  }, []);

  // ── Status polling (Plan §14) ──────────────────────────────────────────────
  const startPolling = (genId: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await authFetch(`/api/generate/status/${genId}`);
        const data = await res.json();
        if (data.status === 'completed') {
          clearInterval(pollRef.current!);
          setResultUrl(data.image_url);
          setStatus('completed');
          queryClient.invalidateQueries({ queryKey: ['user', 'subscription'] });
        } else if (data.status === 'failed') {
          clearInterval(pollRef.current!);
          setErrorMsg(data.error_message || 'Generation failed');
          setStatus('failed');
        }
      } catch (_) {
        // Non-blocking — continue polling on network errors
      }
    }, 2000);
  };

  // ── Generate ───────────────────────────────────────────────────────────────
  const handleGenerate = async () => {
    if (!selectedPreset || !uploadedImage) return;

    // Hard enforcement: check credits
    if (isPaidUser && creditsRemaining < creditCost) {
      setErrorMsg(`Insufficient credits. You need ${creditCost} but have ${creditsRemaining}.`);
      return;
    }

    setStatus('generating');
    setResultUrl(null);
    setErrorMsg(null);

    try {
      const res = await authFetch('/api/generate', {
        method: 'POST',
        body: JSON.stringify({
          imageBase64: uploadedImage,
          preset: selectedPreset.name,
          resolution: selectedResolution,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.error === 'insufficient_credits') {
          setErrorMsg(`Insufficient credits: need ${data.credits_needed}, have ${data.credits_available}.`);
        } else {
          setErrorMsg(data.message || data.error || 'Generation failed');
        }
        setStatus('failed');
        return;
      }

      setGenerationId(data.generation_id);

      // If image is immediately available (sync processing)
      if (data.image_url) {
        setResultUrl(data.image_url);
        setStatus('completed');
        queryClient.invalidateQueries({ queryKey: ['user', 'subscription'] });
      } else {
        // Start polling for async results
        startPolling(data.generation_id);
      }
    } catch (err) {
      setErrorMsg('Network error. Please try again.');
      setStatus('failed');
    }
  };

  const reset = () => {
    setStatus('idle');
    setResultUrl(null);
    setErrorMsg(null);
    setUploadedImage(null);
    setUploadedFile(null);
    setSelectedPreset(null);
    if (pollRef.current) clearInterval(pollRef.current);
  };

  return (
    <div className="p-6 md:p-8 pb-20 max-w-7xl mx-auto w-full">
      
      {/* Header */}
      <div className="hidden md:block mb-10">
        <p className="text-white/40 text-sm mb-1">Generate</p>
        <h1 className="text-4xl font-display font-medium tracking-tight mb-2">
          Create Your Image
        </h1>
        <p className="text-white/50 text-base">
          Pick a preset, upload your product, and let the AI do the rest.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-8">

        {/* ── Left: Main Panel ─────────────────────────────────────────────── */}
        <div className="space-y-6">

          {/* Step 1: Upload */}
          <div>
            <p className="text-xs text-white/40 uppercase tracking-widest font-bold mb-3">
              Step 1 — Upload Your Product
            </p>
            <div
              onDrop={handleDrop}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onClick={() => !uploadedImage && fileInputRef.current?.click()}
              className={`relative rounded-2xl border-2 border-dashed transition-all duration-300 cursor-pointer overflow-hidden
                ${isDragging ? 'border-emerald-400 bg-emerald-400/5' : 'border-white/10 hover:border-white/20 bg-white/[0.01] hover:bg-white/[0.02]'}
                ${uploadedImage ? 'h-72' : 'h-52'}`}
            >
              {uploadedImage ? (
                <>
                  <Image src={uploadedImage} alt="Uploaded" fill className="object-contain p-2" unoptimized />
                  <button
                    onClick={(e) => { e.stopPropagation(); setUploadedImage(null); setUploadedFile(null); }}
                    className="absolute top-3 right-3 p-1.5 bg-black/60 hover:bg-red-500/40 border border-white/10 rounded-lg text-white/60 hover:text-white transition-all backdrop-blur-xl"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <div className="absolute bottom-3 left-3 px-2.5 py-1 bg-black/60 backdrop-blur-xl border border-white/10 rounded-lg text-[10px] text-white/50">
                    {uploadedFile?.name}
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center h-full gap-3 p-8 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
                    <Upload className="w-5 h-5 text-white/40" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white/70">
                      Drop your product image here
                    </p>
                    <p className="text-xs text-white/30 mt-1">PNG, JPG, WebP — up to 10MB</p>
                  </div>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files && handleFileChange(e.target.files[0])}
              />
            </div>
          </div>

          {/* Step 2: Select Preset */}
          <div>
            <p className="text-xs text-white/40 uppercase tracking-widest font-bold mb-3">
              Step 2 — Choose a Style Preset
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => setSelectedPreset(preset)}
                  className={`group relative rounded-xl overflow-hidden aspect-square border-2 transition-all duration-200
                    ${selectedPreset?.id === preset.id
                      ? 'border-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.2)]'
                      : 'border-white/5 hover:border-white/20'}`}
                >
                  <Image src={preset.thumb} alt={preset.name} fill className="object-cover" unoptimized />
                  <div className={`absolute inset-0 bg-gradient-to-t from-black/90 to-transparent transition-opacity ${selectedPreset?.id === preset.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} />
                  <p className={`absolute bottom-0 left-0 right-0 px-1.5 pb-1.5 text-[9px] font-bold text-center truncate transition-opacity ${selectedPreset?.id === preset.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-80'}`}>
                    {preset.name}
                  </p>
                  {selectedPreset?.id === preset.id && (
                    <div className="absolute top-1.5 right-1.5 w-4 h-4 bg-emerald-400 rounded-full flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 text-black" />
                    </div>
                  )}
                  {preset.category === 'premium' && (
                    <div className="absolute top-1.5 left-1.5">
                      <Crown className="w-3 h-3 text-amber-400" />
                    </div>
                  )}
                </button>
              ))}
            </div>
            {selectedPreset && (
              <div className="mt-3 px-3 py-2 bg-white/[0.03] border border-white/5 rounded-xl flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-sm text-white/70">
                  Selected: <span className="text-white font-medium">{selectedPreset.name}</span>
                  <span className="ml-2 text-white/30 text-xs capitalize">({selectedPreset.category})</span>
                </span>
              </div>
            )}
          </div>

          {/* Step 3: Resolution */}
          <div>
            <p className="text-xs text-white/40 uppercase tracking-widest font-bold mb-3">
              Step 3 — Select Resolution
              {!isPaidUser && (
                <span className="ml-2 text-amber-400/70 normal-case font-normal">
                  · Upgrade for HD/Ultra
                </span>
              )}
            </p>
            <div className="grid grid-cols-3 gap-3">
              {RESOLUTIONS.map((res) => {
                const isLocked = !isPaidUser && res.quality !== 'standard';
                return (
                  <button
                    key={res.value}
                    onClick={() => !isLocked && setSelectedResolution(res.value)}
                    disabled={isLocked}
                    className={`relative flex flex-col items-center justify-center py-4 rounded-xl border transition-all duration-200
                      ${selectedResolution === res.value
                        ? 'border-emerald-400 bg-emerald-400/5 text-white'
                        : isLocked
                          ? 'border-white/5 bg-white/[0.01] text-white/20 cursor-not-allowed'
                          : 'border-white/10 bg-white/[0.02] text-white/60 hover:border-white/20 hover:text-white/80'}`}
                  >
                    {isLocked && (
                      <Crown className="w-3 h-3 text-amber-400 absolute top-2 right-2" />
                    )}
                    <span className="font-bold text-base">{res.label}</span>
                    <span className="text-[10px] mt-0.5 opacity-60">{res.sublabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Right: Summary & Generate Panel ──────────────────────────────── */}
        <div className="space-y-4">

          {/* Credit Summary */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
            <h3 className="font-medium text-sm text-white/60 mb-4">Generation Summary</h3>
            
            <div className="space-y-3 mb-5">
              <div className="flex justify-between text-sm">
                <span className="text-white/50">Preset</span>
                <span className="font-medium">{selectedPreset?.name ?? '—'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-white/50">Resolution</span>
                <span className="font-medium">{selectedResolution}</span>
              </div>
              <div className="h-px bg-white/5" />
              <div className="flex justify-between items-center">
                <span className="text-white/50 text-sm">Credit Cost</span>
                <div className="flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  <span className="text-2xl font-bold">{creditCost}</span>
                  <span className="text-white/30 text-xs">credits</span>
                </div>
              </div>

              {isHighCost && (
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-400/5 border border-amber-400/15">
                  <Info className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-amber-400/80">
                    This will use more credits due to higher quality.
                  </p>
                </div>
              )}
            </div>

            {isPaidUser && (
              <div className="mb-5">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-white/40">Credits Remaining</span>
                  <span className={creditsRemaining < creditCost ? 'text-red-400' : 'text-white/70'}>
                    {creditsRemaining} / {userData?.credits_limit ?? 0}
                  </span>
                </div>
                <div className="h-1.5 bg-black/50 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all"
                    style={{
                      width: userData?.credits_limit
                        ? `${Math.min(100, ((userData.credits_limit - creditsRemaining) / userData.credits_limit) * 100)}%`
                        : '0%'
                    }}
                  />
                </div>
              </div>
            )}

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={!selectedPreset || !uploadedImage || status === 'generating'}
              className={`w-full py-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-300
                ${(!selectedPreset || !uploadedImage || status === 'generating')
                  ? 'bg-white/5 text-white/20 cursor-not-allowed'
                  : 'bg-emerald-400 hover:bg-emerald-300 text-black shadow-[0_0_20px_rgba(52,211,153,0.3)] hover:shadow-[0_0_30px_rgba(52,211,153,0.4)]'}`}
            >
              {status === 'generating' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Image
                  {selectedPreset && <ArrowRight className="w-4 h-4 ml-1" />}
                </>
              )}
            </button>

            {!isPaidUser && (
              <p className="text-center text-xs text-white/30 mt-3">
                Free tier: Standard resolution only, watermarked output.
              </p>
            )}
          </div>

          {/* Result Panel */}
          {(status === 'completed' || status === 'failed' || status === 'generating') && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium text-sm text-white/60">Result</h3>
                {status !== 'generating' && (
                  <button
                    onClick={reset}
                    className="text-xs text-white/30 hover:text-white/60 transition-colors"
                  >
                    Generate New
                  </button>
                )}
              </div>

              {status === 'generating' && (
                <div className="flex flex-col items-center justify-center gap-4 py-12">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full border-2 border-emerald-400/20 border-t-emerald-400 animate-spin" />
                    <Sparkles className="absolute inset-0 m-auto w-6 h-6 text-emerald-400" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-white/70">Processing your image...</p>
                    <p className="text-xs text-white/30 mt-1">This may take 15–30 seconds</p>
                  </div>
                </div>
              )}

              {status === 'completed' && resultUrl && (
                <div className="space-y-3">
                  <div className="relative rounded-xl overflow-hidden aspect-square">
                    <Image src={resultUrl} alt="Generated result" fill className="object-cover" unoptimized />
                  </div>
                  <a
                    href={resultUrl}
                    download
                    className="w-full py-2.5 bg-white hover:bg-zinc-200 text-black text-sm font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
                  >
                    Download Result
                  </a>
                </div>
              )}

              {status === 'failed' && (
                <div className="flex flex-col items-center gap-3 py-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                    <AlertCircle className="w-5 h-5 text-red-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-red-400">Generation failed</p>
                    <p className="text-xs text-white/30 mt-1 max-w-xs">{errorMsg}</p>
                  </div>
                  <button
                    onClick={handleGenerate}
                    className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
                  >
                    Try Again
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
