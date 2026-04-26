'use client';

import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  Upload, Sparkles, Zap, ArrowLeft, X,
  Loader2, Check, AlertCircle, Crown,
  RefreshCw, Download, ImageIcon, Layers, Monitor, Target,
  Crop as CropIcon, ImagePlus
} from 'lucide-react';
import { useUserData } from '@/lib/hooks/use-user-data';
import { useQueryClient } from '@tanstack/react-query';
import { authFetch } from '@/lib/auth-fetch';
import { motion, AnimatePresence } from 'framer-motion';

import ReactCrop, { Crop, PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import getCroppedImg from '@/lib/utils/cropImage';

// ─── Types & Constants ───────────────────────────────────────────────────────
interface Preset {
  id:          string;
  name:        string;
  slug:        string;
  category:    'standard' | 'enhanced' | 'advanced' | 'premium';
  description: string | null;
  thumb_url:   string | null;
  sort_order:  number;
}

/**
 * Credit preview mapping — mirrors MODEL_COST_TABLE in lib/constants/pricing.ts.
 * These are the per-category MODEL base costs at Standard (1K) resolution.
 * category → representative model → credit cost at standard quality
 *
 * Note: hidden_prompt and preferred_model are NOT exposed to the client API for
 * security reasons (§3 prompt protection). We derive a preview cost from the
 * preset category tier instead.
 */
const CATEGORY_TO_BASE_COST: Record<string, number> = {
  standard: 1,   // gemini-2.5-flash / nano-banana-base = 1 credit
  enhanced: 4,   // nano-banana-pro / flux-2-pro = 4 credits
  advanced: 5,   // nano-banana-pro-2 / seedream-4.5 = 5 credits
  premium:  9,   // ideogram-3.0 = 9 credits (absolute max tier)
};

// ─── Credit Preview (mirrors server pricing.ts) ─────────────────────────────────────────────────
// MUST stay in sync with RESOLUTION_CREDIT_MULTIPLIERS +
// ASPECT_CREDIT_MULTIPLIERS + computeCreditCost() in lib/constants/pricing.ts
// These are UI-only estimates; server calculation is always authoritative.

/** quality value -> resolution tier -> multiplier */
const QUALITY_TO_RESOLUTION: Record<string, string> = {
  standard: '1K',
  hd:       '2K',
  high:     '2K',
  ultra:    '4K',
};

const RES_MULT: Record<string, number> = { '1K': 1.0, '2K': 1.5, '4K': 2.5 };
const ASPECT_MULT: Record<string, number> = {
  '1:1': 1.0, '16:9': 1.0, '9:16': 1.0,
  '4:3': 1.0, '3:4':  1.0, '3:2':  1.0, '2:3': 1.0,
  '21:9': 1.1, '4:5': 1.1,
};

function getPreviewCreditCost(
  category: string,
  quality:  string,
  aspectRatio: string = '1:1'
): number {
  const base       = CATEGORY_TO_BASE_COST[category.toLowerCase()] ?? 1;
  const resTier    = QUALITY_TO_RESOLUTION[quality] ?? '1K';
  const resMult    = RES_MULT[resTier]              ?? 1.0;
  const aspectMult = ASPECT_MULT[aspectRatio]       ?? 1.0;
  return Math.max(1, Math.ceil(base * resMult * aspectMult));
}

// ─── Resolution dimensions (mirrors lib/constants/resolutions.ts RESOLUTIONS) ────────
// Keep in sync with that file. These are display values for the UI only.
const RESOLUTION_DIMS: Record<string, Record<string, { w: number; h: number }>> = {
  '1K': {
    '1:1':  { w: 1024, h: 1024 }, '16:9': { w: 1344, h: 768  }, '9:16': { w: 768,  h: 1344 },
    '4:3':  { w: 1152, h: 864  }, '3:4':  { w: 864,  h: 1152 }, '3:2':  { w: 1216, h: 832  },
    '2:3':  { w: 832,  h: 1216 }, '21:9': { w: 1344, h: 576  }, '4:5':  { w: 896,  h: 1120 },
  },
  '2K': {
    '1:1':  { w: 2048, h: 2048 }, '16:9': { w: 2688, h: 1536 }, '9:16': { w: 1536, h: 2688 },
    '4:3':  { w: 2304, h: 1728 }, '3:4':  { w: 1728, h: 2304 }, '3:2':  { w: 2432, h: 1664 },
    '2:3':  { w: 1664, h: 2432 }, '21:9': { w: 2688, h: 1152 }, '4:5':  { w: 1792, h: 2240 },
  },
  '4K': {
    '1:1':  { w: 4096, h: 4096 }, '16:9': { w: 5376, h: 3072 }, '9:16': { w: 3072, h: 5376 },
    '4:3':  { w: 4608, h: 3456 }, '3:4':  { w: 3456, h: 4608 }, '3:2':  { w: 4864, h: 3328 },
    '2:3':  { w: 3328, h: 4864 }, '21:9': { w: 5376, h: 2304 }, '4:5':  { w: 3584, h: 4480 },
  },
};

const MASTER_ASPECT_RATIOS = [
  { id: '21:9', label: 'Ultrawide', category: 'Film',    w: 21, h: 9  },
  { id: '16:9', label: 'Desktop',   category: 'Devices', w: 16, h: 9  },
  { id: '4:3',  label: 'Classic',   category: 'Devices', w: 4,  h: 3  },
  { id: '1:1',  label: 'Square',    category: 'Socials', w: 1,  h: 1  },
  { id: '4:5',  label: 'Instagram', category: 'Socials', w: 4,  h: 5  },
  { id: '2:3',  label: 'Portrait',  category: 'Socials', w: 2,  h: 3  },
  { id: '9:16', label: 'TikTok',    category: 'Socials', w: 9,  h: 16 },
] as const;

function getResolution(aspect: string, quality: string): string {
  const tier = QUALITY_TO_RESOLUTION[quality] ?? '1K';
  const dims = RESOLUTION_DIMS[tier]?.[aspect];
  if (!dims) return '1024 × 1024';
  return `${dims.w} × ${dims.h}`;
}

const QUALITY_OPTIONS = [
  { value: 'standard', label: 'STD', quality: 'standard' },
  { value: 'high',     label: 'HIGH', quality: 'hd'       },
  { value: 'ultra',    label: 'PRO',  quality: 'ultra'    },
] as const;

type GenerationStatus = 'idle' | 'generating' | 'completed' | 'failed';

// ─── Shared UI Components ────────────────────────────────────────────────────
function PresetNotFound({ presetId }: { presetId: string }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center bg-[#050505] text-zinc-100 relative">
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] pointer-events-none mix-blend-overlay"></div>
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }} 
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-20 h-20 rounded-[2rem] bg-white/[0.015] border border-white/[0.05] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex items-center justify-center mb-6 relative z-10 backdrop-blur-3xl"
      >
        <ImageIcon className="w-8 h-8 text-white/20" />
      </motion.div>
      <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-2xl font-display font-medium text-white mb-2 relative z-10">
        Workspace Offline
      </motion.h1>
      <p className="text-white/40 text-sm mb-8 max-w-xs relative z-10">
        Preset <span className="text-white/60 font-mono">{presetId}</span> isolated or unavailable.
      </p>
      <div className="relative z-10">
        <Link href="/dashboard/presets" className="inline-flex items-center gap-2 px-6 py-3 bg-white hover:bg-zinc-200 text-black text-sm font-bold rounded-xl transition-all shadow-[0_0_30px_rgba(255,255,255,0.1)]">
          <ArrowLeft className="w-4 h-4" />
          Abort System
        </Link>
      </div>
    </div>
  );
}

function SegmentedControl({ name, options, selected, onChange, lockedOptions = [] }: any) {
  return (
    <div className="flex bg-[#0A0A0A]/80 p-1.5 rounded-xl border border-white/[0.04] backdrop-blur-3xl relative w-full shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)]">
      {options.map((opt: any) => {
        const isActive = selected === opt.value;
        const isLocked = lockedOptions.includes(opt.value);
        return (
          <button
            key={opt.value}
            onClick={() => !isLocked && onChange(opt.value)}
            disabled={isLocked}
            className={`relative flex-1 py-3 px-2 rounded-[10px] text-[10px] sm:text-xs font-black uppercase tracking-[0.1em] transition-all z-10 flex flex-col items-center justify-center gap-1 min-w-0
              ${isActive ? 'text-white shadow-xl' : isLocked ? 'text-zinc-700 cursor-not-allowed' : 'text-white/30 hover:text-white/60 hover:bg-white/[0.02]'}`}
          >
            {isActive && (
              <motion.div
                layoutId={`segmented-active-${name}`}
                className="absolute inset-0 bg-gradient-to-r from-violet-600/30 to-indigo-600/30 rounded-[10px] border border-violet-500/40 shadow-[0_0_25px_rgba(139,92,246,0.25)] z-[-1]"
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
              />
            )}
            <span className="flex items-center justify-center gap-1 z-10 w-full truncate text-center drop-shadow-md">
              {opt.label}
              {isLocked && <Crown className="w-3 h-3 opacity-50 shrink-0" />}
            </span>
          </button>
        )
      })}
    </div>
  )
}

// ─── Pro-Max Aspect Ratio Engine ─────────────────────────────────────────────
function AspectRatioEngine({ selected, onChange, quality }: { selected: string, onChange: (val: string) => void, quality: string }) {
  const PREDEFINED_RATIOS = ['2:3', '1:1', '16:9'];
  const initialCustomMode = !PREDEFINED_RATIOS.includes(selected);
  const [isCustomMode, setIsCustomMode] = useState(initialCustomMode);

  // Sync up Custom mode state if selection magically changes from elsewhere
  useEffect(() => {
    if (!PREDEFINED_RATIOS.includes(selected)) {
      setIsCustomMode(true);
    }
  }, [selected]);

  const currentIndex = MASTER_ASPECT_RATIOS.findIndex(r => r.id === selected) !== -1 ? MASTER_ASPECT_RATIOS.findIndex(r => r.id === selected) : 3;
  const activeRatio = MASTER_ASPECT_RATIOS[currentIndex];
  const resolution = getResolution(activeRatio.id, quality);

  // Determine active Custom state
  const showAdvanced = isCustomMode || !PREDEFINED_RATIOS.includes(selected);

  return (
    <div className="flex flex-col gap-4">
       {/* Top: Visualizer & Output Math */}
       <div className="flex items-center gap-4 rounded-2xl bg-[#080808] p-3 border border-white/[0.04] shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)]">
          <div className="w-[70px] h-[70px] bg-black/40 rounded-xl overflow-hidden flex items-center justify-center shrink-0 border border-white/5 relative shadow-inner">
              <motion.div 
                layout
                initial={false}
                animate={{
                  aspectRatio: `${activeRatio.w} / ${activeRatio.h}`,
                  width: activeRatio.w >= activeRatio.h ? '75%' : 'auto',
                  height: activeRatio.h > activeRatio.w ? '75%' : 'auto'
                }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                className="border-[1.5px] border-indigo-400 border-dashed flex flex-col items-center justify-center relative shadow-[0_0_15px_rgba(139,92,246,0.2)] bg-indigo-500/10"
              />
          </div>
          <div className="flex flex-col flex-1 pl-1">
             <span className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-1">Target Output</span>
             <span className="text-sm font-mono font-bold text-indigo-400 leading-none">{resolution}</span>
             <span className="text-[10px] text-zinc-400 mt-1.5 font-medium">{activeRatio.label} <span className="font-mono opacity-50 ml-1">({activeRatio.id})</span></span>
          </div>
       </div>

       {/* Top 4 Quick Selectors */}
       <div className="flex bg-[#0A0A0A]/80 p-1.5 rounded-xl border border-white/[0.04] backdrop-blur-3xl shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)] relative">
           {PREDEFINED_RATIOS.map(ratioId => {
             const isActive = selected === ratioId && !showAdvanced;
             return (
               <button
                 key={ratioId}
                 onClick={() => { onChange(ratioId); setIsCustomMode(false); }}
                 className={`relative flex-1 py-3 px-2 rounded-[10px] text-[10px] sm:text-[11px] font-black tracking-[0.1em] transition-all z-10 flex flex-col items-center justify-center
                   ${isActive ? 'text-white shadow-xl' : 'text-white/30 hover:text-white/60 hover:bg-white/[0.02]'}`}
               >
                 {isActive && (
                   <motion.div
                     layoutId="segmented-active-aspect-ratio"
                     className="absolute inset-0 bg-gradient-to-r from-violet-600/30 to-indigo-600/30 rounded-[10px] border border-violet-500/40 shadow-[0_0_25px_rgba(139,92,246,0.25)] z-[-1]"
                     transition={{ type: "spring", stiffness: 400, damping: 25 }}
                   />
                 )}
                 {ratioId}
               </button>
             )
           })}
           
           <button
             onClick={() => setIsCustomMode(true)}
             className={`relative flex-1 py-3 px-2 rounded-[10px] text-[10px] sm:text-[11px] font-black tracking-[0.1em] uppercase transition-all z-10 flex flex-col items-center justify-center
                 ${showAdvanced ? 'text-white shadow-xl' : 'text-white/30 hover:text-white/60 hover:bg-white/[0.02]'}`}
           >
              {showAdvanced && (
                   <motion.div
                     layoutId="segmented-active-aspect-ratio"
                     className="absolute inset-0 bg-gradient-to-r from-violet-600/30 to-indigo-600/30 rounded-[10px] border border-violet-500/40 shadow-[0_0_25px_rgba(139,92,246,0.25)] z-[-1]"
                     transition={{ type: "spring", stiffness: 400, damping: 25 }}
                   />
              )}
              Custom
           </button>
       </div>

       {/* Advanced Custom Controls */}
       <AnimatePresence>
         {showAdvanced && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex flex-col gap-4 overflow-hidden"
            >
               {/* Slider Range */}
               <div className="flex items-center gap-3 w-full px-2 pt-2">
                  <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest shrink-0 w-8 text-right">Wide</span>
                  <div className="flex-1 relative flex items-center h-4">
                     <div className="absolute inset-0 top-1/2 -translate-y-1/2 h-1.5 bg-[#050505] rounded-full shadow-inner border border-white/5 pointer-events-none" />
                     <input 
                        type="range" 
                        min="0" max={MASTER_ASPECT_RATIOS.length - 1} step="1" 
                        value={currentIndex}
                        onChange={(e) => {
                           onChange(MASTER_ASPECT_RATIOS[parseInt(e.target.value)].id);
                           setIsCustomMode(true);
                        }}
                        className="w-full appearance-none bg-transparent cursor-pointer relative z-10 
                                   [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 
                                   [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-[4px] [&::-webkit-slider-thumb]:border-indigo-500 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-[0_0_15px_rgba(139,92,246,0.6)] 
                                   [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-125"
                     />
                  </div>
                  <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest shrink-0 w-8">Tall</span>
               </div>

               {/* Categorized Pill Buttons */}
               <div className="flex flex-col gap-3 opacity-90 hover:opacity-100 transition-opacity mb-2">
                  {['Socials', 'Devices', 'Film'].map(cat => {
                    const items = MASTER_ASPECT_RATIOS.filter(r => r.category === cat);
                    if (items.length === 0) return null;
                    return (
                      <div key={cat} className="flex flex-col gap-1.5">
                        <span className="text-[8px] font-black text-zinc-600 uppercase tracking-widest px-1">{cat}</span>
                        <div className="grid grid-cols-2 gap-1.5">
                          {items.map(r => (
                             <button 
                                key={r.id} 
                                onClick={() => { onChange(r.id); setIsCustomMode(true); }}
                                className={`py-1.5 px-2.5 rounded-[10px] text-[10px] font-bold flex items-center justify-between border transition-all
                                  ${selected === r.id ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300 shadow-[0_0_15px_rgba(139,92,246,0.2)] scale-[1.02] z-10' : 'bg-white/[0.02] border-white/5 text-zinc-400 hover:bg-white/[0.05] hover:text-white'}
                                `}
                             >
                               <span>{r.label}</span>
                               <span className="font-mono text-[9px] opacity-50">{r.id}</span>
                             </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
               </div>
            </motion.div>
         )}
       </AnimatePresence>
    </div>
  )
}

// ─── Main Flowchart Page ─────────────────────────────────────────────────────
export default function PresetFlowchartPage() {
  const params  = useParams<{ presetId: string }>();
  const presetId = params.presetId;

  const { data: userData }   = useUserData();
  const queryClient          = useQueryClient();

  // Basic State
  const [preset,         setPreset]        = useState<Preset | null>(null);
  const [presetLoading,  setPresetLoading] = useState(true);
  const [presetNotFound, setPresetNotFound] = useState(false);

  const [selectedQuality, setSelectedQuality] = useState<string>('standard');
  const [selectedAspect,  setSelectedAspect]  = useState<string>('1:1');

  // File State
  const [uploadedImage,   setUploadedImage]   = useState<string | null>(null);
  const [uploadedFile,    setUploadedFile]    = useState<File | null>(null);
  const [isDragging,      setIsDragging]      = useState(false);
  
  // Crop State
  const [isCropping,      setIsCropping]      = useState(false);
  const [crop,            setCrop]            = useState<Crop>();
  const [completedCrop,   setCompletedCrop]   = useState<PixelCrop | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  // Sequence State
  const [status,          setStatus]          = useState<GenerationStatus>('idle');
  const [resultUrl,       setResultUrl]       = useState<string | null>(null);
  const [errorMsg,        setErrorMsg]        = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollRef      = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load Preset
  useEffect(() => {
    if (!presetId) return;
    async function fetchPreset() {
      try {
        setPresetLoading(true);
        const res  = await authFetch('/api/presets');
        const data = await res.json();
        if (res.ok && Array.isArray(data.presets)) {
          const found = data.presets.find((p: Preset) => p.id === presetId || p.slug === presetId);
          if (found) setPreset(found);
          else setPresetNotFound(true);
        } else setPresetNotFound(true);
      } catch { setPresetNotFound(true); } 
      finally { setPresetLoading(false); }
    }
    fetchPreset();
  }, [presetId]);

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  // Economics
  const isPaidUser       = userData !== undefined && userData?.plan !== 'free';
  const creditsRemaining = useMemo(() => Math.max(0, (userData?.credits_limit ?? 0) - (userData?.credits_used ?? 0)), [userData]);
  const creditCostPreview = preset ? getPreviewCreditCost(preset.category, selectedQuality, selectedAspect) : 0;
  const hasEnoughCredits  = isPaidUser ? creditsRemaining >= creditCostPreview : true;
  const isLocked = !isPaidUser && preset?.category === 'premium';
  
  const predictedResolution = getResolution(selectedAspect, selectedQuality);

  // File Drop
  const handleFileChange = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return setErrorMsg('Only images supported.');
    if (file.size > 10 * 1024 * 1024) return setErrorMsg('Image limit is 10MB.');
    setUploadedFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedImage(reader.result as string);
      setCrop(undefined); // Reset crop if they upload a new image
    };
    reader.readAsDataURL(file);
    setErrorMsg(null);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileChange(file);
  }, [handleFileChange]);

  // Execute Reframe Cropping
  const confirmCrop = async () => {
    if (!uploadedImage || !completedCrop || !imgRef.current) {
        setIsCropping(false);
        return;
    }
    
    const image = imgRef.current;
    if (completedCrop.width === 0 || completedCrop.height === 0) {
      setIsCropping(false);
      return; 
    }

    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;

    const actualCrop = {
      x: completedCrop.x * scaleX,
      y: completedCrop.y * scaleY,
      width: completedCrop.width * scaleX,
      height: completedCrop.height * scaleY,
    };

    try {
      const croppedImageBase64 = await getCroppedImg(uploadedImage, actualCrop);
      setUploadedImage(croppedImageBase64); 
      setIsCropping(false);
      setCrop(undefined);
    } catch (e) {
      console.error(e);
      setErrorMsg("Failed to reframe the target matrix.");
    }
  };

  // Generation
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
          setErrorMsg(data.error_message || 'AI sequence failed.');
          setStatus('failed');
        }
      } catch { /* ignore */ }
    }, 2000);
  };

  const handleGenerate = async () => {
    if (!preset || !uploadedImage) return;
    if (isPaidUser && !hasEnoughCredits) return setErrorMsg('Insufficient computational credits.');
    setStatus('generating'); setResultUrl(null); setErrorMsg(null);
    try {
      const payload = {
        preset_id: preset.id, 
        image_url: uploadedImage, 
        quality: selectedQuality, 
        aspect_ratio: selectedAspect,
        idempotency_key: crypto.randomUUID()
      };
      const res = await authFetch('/api/generate', {
        method: 'POST', body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || data.error || 'Sequence rejected.');
        setStatus('failed');
        return;
      }
      // Prefer image_data (base64 data URI) for immediate display.
      // Falls back to image_url (R2) if image_data is not present.
      if (data.image_data || data.image_url) {
        setResultUrl(data.image_data ?? data.image_url);
        setStatus('completed');
        queryClient.invalidateQueries({ queryKey: ['user', 'subscription'] });
      } else {
        startPolling(data.generation_id);
      }
    } catch {
      setErrorMsg('Network anomaly detected.');
      setStatus('failed');
    }
  };

  const reset = () => {
    setStatus('idle'); setResultUrl(null); setErrorMsg(null);
    setUploadedImage(null); setUploadedFile(null); setIsCropping(false);
    setCrop(undefined);
    if (pollRef.current) clearInterval(pollRef.current);
  };

  // ──────────────────────────────────────────────────────────────────────────
  // SKELETON
  // ──────────────────────────────────────────────────────────────────────────
  if (presetLoading) return (
    <div className="min-h-screen flex flex-col items-center pt-24 px-6 bg-[#050505] text-white">
      <div className="w-24 h-24 rounded-3xl bg-white/[0.02] border border-white/[0.05] animate-pulse mb-6" />
      <div className="w-48 h-6 bg-white/[0.02] rounded-full animate-pulse mb-20" />
      <div className="w-full max-w-[1300px] flex gap-4 lg:gap-6">
         <div className="flex-[6_6_0%] aspect-[4/3] bg-white/[0.02] border border-white/[0.05] rounded-[2rem] animate-pulse" />
         <div className="flex-[4_4_0%] bg-white/[0.02] border border-white/[0.05] rounded-[2rem] animate-pulse" />
      </div>
    </div>
  );

  if (presetNotFound || !preset) return <PresetNotFound presetId={presetId || 'Unknown'} />;

  const gradientState = status === 'generating' ? 'from-indigo-900/30 via-[#030303] to-[#030303]' : 'from-indigo-950/10 via-[#030303] to-[#030303]';

  return (
    <div className="relative min-h-screen overflow-x-hidden pt-4 pb-20 font-sans bg-[#030303] text-zinc-100 selection:bg-indigo-500/30 flex flex-col">
      
      {/* ── Minimalist Void Background ── */}
      <motion.div initial={false} animate={{ opacity: 1 }} transition={{ duration: 1 }} className={`fixed inset-0 z-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] ${gradientState}`} />
      <div className="fixed inset-0 z-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.04] mix-blend-overlay pointer-events-none" />

      {/* ── Minimal Floating Navbar ── */}
      <motion.div 
        initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative z-30 flex items-center justify-between px-4 sm:px-8 max-w-[1400px] w-full mx-auto mb-6"
      >
        <Link href="/dashboard/presets" className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.01] border border-white/[0.05] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] text-white/50 hover:text-white transition-all hover:bg-white/[0.05] backdrop-blur-xl group">
           <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" /> <span className="text-[11px] font-bold uppercase tracking-wider hidden sm:inline">Abort to Hub</span>
        </Link>
        <div className="flex bg-black/40 rounded-xl px-4 py-2 border border-white/[0.05] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] items-center gap-3 backdrop-blur-2xl">
           <div className={`p-1.5 rounded-md ${isPaidUser && !hasEnoughCredits ? 'bg-red-500/20 text-red-400' : 'bg-indigo-500/20 text-indigo-400'} shadow-inner`}>
              <Zap className="w-3.5 h-3.5" />
           </div>
           <div className="flex flex-col">
              <span className={`text-xs font-black tracking-wide leading-none ${isPaidUser && !hasEnoughCredits ? 'text-red-400' : 'text-zinc-100'}`}>
                {creditsRemaining} <span className="text-zinc-500 font-medium ml-0.5">CR</span>
              </span>
           </div>
        </div>
      </motion.div>

      {/* ── WORKSTATION CONSOLE WRAPPER ── */}
      <div className="relative z-20 flex-1 w-full max-w-[1400px] mx-auto flex flex-col items-center justify-center px-2 sm:px-6">
        
        <motion.div 
          initial={{ opacity: 0, y: 30, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.5, ease: "easeOut", staggerChildren: 0.1 }}
          className="w-full flex flex-col items-center"
        >
          {/* Preset Context Header */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: "easeOut" }} className="flex flex-col items-center mb-8 relative z-30">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[2rem] bg-[#050505] border border-white/[0.05] shadow-[inset_0_2px_10px_rgba(255,255,255,0.05),0_10px_30px_rgba(0,0,0,0.5)] p-1.5 mb-4 relative overflow-hidden flex items-center justify-center">
              {preset.thumb_url ? (
                <Image src={preset.thumb_url} alt={preset.name} fill className="object-cover rounded-[1.6rem]" unoptimized />
              ) : (
                <Layers className="w-6 h-6 text-indigo-500/40" />
              )}
              {isLocked && <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center rounded-[1.6rem]"><Crown className="text-indigo-400/80 w-6 h-6 drop-shadow-[0_0_10px_rgba(139,92,246,0.8)]"/></div>}
            </div>
            
            <div className="flex items-center gap-2 mb-1">
              <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(139,92,246,0.8)] animate-[pulse_2s_infinite]" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400 leading-none">Console Online</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-medium tracking-tight text-white mb-2">{preset.name}</h1>
          </motion.div>

          {/* ── THE MASTER BENTO CONSOLE (NEVER STACKS) ── */}
          <div className="w-full p-2 sm:p-4 rounded-[2rem] bg-white/[0.015] border border-white/[0.05] shadow-[0_40px_100px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-3xl relative overflow-hidden">
            {/* Glossy top edge highlight for realism */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.15] to-transparent pointer-events-none" />
            
            {/* Internal Flex Row - Strictly non-stacking */}
            <div className="flex flex-row gap-2 sm:gap-4 w-full h-[65vh] min-h-[500px] max-h-[800px]">
              
              {/* ── LEFT PANE: VISUALIZER STAGE (60%) ── */}
              <div className="flex-[6_6_0%] flex flex-col relative min-w-0 bg-[#050505] rounded-[1.5rem] border border-white/[0.03] shadow-inner overflow-hidden group">
                  <div className="absolute top-4 left-4 z-20 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/40 border border-white/[0.05] backdrop-blur-md">
                     <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Node</span>
                     <span className="text-[9px] font-bold text-zinc-300 uppercase">Primary Viewport</span>
                  </div>

                  <div className="absolute inset-0 flex items-center justify-center p-2 sm:p-4">
                     <AnimatePresence mode="wait">
                       
                       {/* Completed Result with Cinematic Blur Reveal */}
                       {status === 'completed' && resultUrl ? (
                         <motion.div 
                           key="completed" 
                           initial={{ opacity: 0, scale: 1.15, filter: 'blur(20px)' }} 
                           animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} 
                           exit={{ opacity: 0 }} 
                           transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} // Heavy cinematic ease
                           className="relative w-full h-full rounded-[1.25rem] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.8)] border border-white/10"
                         >
                           <Image src={resultUrl} alt="Result" fill className="object-cover transition-transform duration-[20s] ease-linear hover:scale-105" unoptimized />
                           <motion.div initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 1.5 }} className="absolute inset-0 bg-indigo-500/20 mix-blend-overlay pointer-events-none" />
                         </motion.div>
                       
                       ) : uploadedImage ? (
                         // Uploaded Component
                         <motion.div key="uploaded" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative w-full h-full rounded-[1rem] overflow-hidden border border-white/[0.02]">
                            
                            {/* CROPPING MODE OVERLAY */}
                            {isCropping ? (
                              <div className="absolute inset-0 z-40 bg-[#060606] flex flex-col justify-center items-center px-4 pb-20 pt-10 shadow-inner">
                                 <div className="relative flex items-center justify-center w-full h-full max-h-full overflow-hidden">
                                   <ReactCrop
                                     crop={crop}
                                     onChange={(_, percentCrop) => setCrop(percentCrop)}
                                     onComplete={(c) => setCompletedCrop(c)}
                                     className="rounded-lg transition-all shadow-[0_0_50px_rgba(0,0,0,0.9)] border border-white/5 flex items-center justify-center bg-black/50"
                                   >
                                     <img 
                                       ref={imgRef} 
                                       src={uploadedImage} 
                                       alt="Crop Preview" 
                                       style={{ maxHeight: '50vh', maxWidth: '100%', objectFit: 'contain' }}
                                       className="opacity-95 block rounded-lg" 
                                       crossOrigin="anonymous" 
                                     />
                                   </ReactCrop>
                                 </div>

                                 {/* Custom High-End Crop Handles Styles */}
                                 <style dangerouslySetInnerHTML={{__html: `
                                   .ReactCrop__drag-handle { background: transparent !important; border: none !important; width: 14px !important; height: 14px !important; }
                                   .ReactCrop__drag-handle::after { content: ''; position: absolute; inset: -2px; background: white; border-radius: 9999px; box-shadow: 0 0 10px rgba(139, 92, 246, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.5); border: 1px solid rgba(255, 255, 255, 0.1); transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1); }
                                   .ReactCrop__drag-handle:hover::after { transform: scale(1.5); background: #c7d2fe; box-shadow: 0 0 15px rgba(139, 92, 246, 1); }
                                   .ReactCrop__crop-selection { border: 2px solid rgba(255,255,255,0.7) !important; box-shadow: 0 0 0 9999em rgba(0, 0, 0, 0.8) !important; border-radius: 4px; }
                                 `}} />

                                 {/* Crop Bottom Bar Controls */}
                                 <motion.div 
                                    initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 25 }}
                                    className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center justify-center gap-3 z-50 bg-black/80 px-4 py-2.5 border border-white/10 rounded-2xl backdrop-blur-2xl shadow-[0_30px_60px_rgba(0,0,0,0.9)]"
                                 >
                                    <button onClick={() => setIsCropping(false)} className="px-4 py-2 text-[10px] font-black tracking-widest uppercase bg-transparent hover:bg-white/5 text-zinc-400 hover:text-white rounded-xl transition-colors">
                                      Cancel
                                    </button>
                                    <div className="w-px h-6 bg-white/10 mx-1"></div>
                                    <button onClick={confirmCrop} className="px-5 py-2 text-[10px] font-black tracking-widest uppercase bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-[0_0_20px_rgba(139,92,246,0.3)] transition-all flex items-center gap-2">
                                      <CropIcon className="w-3.5 h-3.5" /> Apply Reframe
                                    </button>
                                 </motion.div>
                              </div>
                            ) : (
                              // STANDARD IMAGE VIEW
                              <>
                                <Image src={uploadedImage} alt="Reference" fill className={`object-cover transition-all duration-700 ${status === 'generating' ? 'opacity-20 grayscale scale-[1.03] blur-sm' : 'opacity-100'}`} unoptimized />
                                {(status === 'idle' || status === 'failed') && (
                                  <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={reset} className="absolute top-4 right-4 p-2 bg-black/60 hover:bg-white hover:text-black rounded-[0.75rem] text-white border border-white/20 backdrop-blur-xl transition-colors z-40 shadow-2xl">
                                    <X className="w-3.5 h-3.5" />
                                  </motion.button>
                                )}

                                {/* Error Output Overlay */}
                                {status === 'failed' && (
                                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#050505]/80 backdrop-blur-md shadow-[inset_0_0_60px_rgba(239,68,68,0.1)] border-2 border-red-500/20 rounded-[1rem]">
                                     <div className="w-16 h-16 rounded-[1.25rem] bg-red-500/10 border border-red-500/30 flex justify-center items-center mb-4 shadow-[0_0_30px_rgba(239,68,68,0.2)]">
                                       <AlertCircle className="w-7 h-7 text-red-500" />
                                     </div>
                                     <span className="text-sm font-black uppercase tracking-[0.2em] text-red-500 mb-2 drop-shadow-md">System Override</span>
                                     <p className="text-[11px] text-red-300/80 font-medium px-8 text-center max-w-xs leading-relaxed">
                                       {errorMsg || "The neural engine rejected this sequence. Verify payload compliance and try again."}
                                     </p>
                                  </motion.div>
                                )}

                                {/* Floating Dock-Style Toolbar */}
                                {status === 'idle' && (
                                  <motion.div 
                                    initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 350, damping: 25, delay: 0.1 }}
                                    className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center p-1.5 bg-black/60 backdrop-blur-xl border border-white/10 rounded-[1.25rem] shadow-[0_20px_40px_rgba(0,0,0,0.5)] z-30 overflow-hidden"
                                  >
                                    <div className="absolute inset-0 bg-gradient-to-t from-white/5 to-transparent pointer-events-none" />
                                    <button onClick={() => setIsCropping(true)} className="px-6 py-2.5 hover:bg-white/10 rounded-xl text-zinc-300 hover:text-indigo-400 transition-colors group relative flex items-center gap-2">
                                      <CropIcon className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:scale-110" />
                                      <span className="text-[10px] font-black uppercase tracking-widest text-zinc-300 group-hover:text-white drop-shadow-md">Reframe Matrix</span>
                                    </button>
                                  </motion.div>
                                )}

                                {/* Generative Neural Overlay */}
                                {status === 'generating' && (
                                  <div className="absolute inset-0 z-20 flex items-center justify-center">
                                    {/* Grid background */}
                                    <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_10%,transparent_100%)] pointer-events-none blur-[1px]" />
                                    {/* Scanning Line */}
                                    <motion.div 
                                      initial={{ top: '-20%' }} animate={{ top: '120%' }} transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }}
                                      className="absolute left-0 right-0 h-[2px] bg-indigo-400 shadow-[0_0_30px_8px_rgba(139,92,246,0.5)]"
                                    />
                                    {/* Central Core Spinner */}
                                    <div className="relative bg-[#080808]/80 backdrop-blur-2xl border border-indigo-500/40 shadow-[0_0_50px_rgba(139,92,246,0.25),inset_0_1px_0_rgba(255,255,255,0.1)] rounded-[1.5rem] p-6 flex flex-col items-center gap-4">
                                       <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                                       <span className="text-[11px] font-black uppercase tracking-[0.25em] text-indigo-300">Synthesizing Asset</span>
                                    </div>
                                  </div>
                                )}
                              </>
                            )}
                         </motion.div>
                       
                       ) : (
                         
                         // Empty State Holographic Dropzone
                         <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full h-full flex flex-col items-center justify-center relative">
                            <svg className="absolute inset-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg">
                               <rect x="2" y="2" width="calc(100% - 4px)" height="calc(100% - 4px)" rx="24" className="stroke-indigo-500/20 fill-transparent stroke-2 [stroke-dasharray:10_10] animate-[marching-ants_2s_linear_infinite]" />
                            </svg>
                            <style dangerouslySetInnerHTML={{__html:`@keyframes marching-ants { to { stroke-dashoffset: -20; } }`}}/>

                            <motion.div
                              role="button"
                              tabIndex={0}
                              onDrop={handleDrop}
                              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                              onDragLeave={() => setIsDragging(false)}
                              onClick={() => fileInputRef.current?.click()}
                              className={`w-full max-w-md aspect-[4/3] rounded-[1.5rem] bg-[#080808] border transition-all duration-500 flex flex-col items-center justify-center p-6 text-center cursor-pointer relative z-10 overflow-hidden
                                ${isDragging ? 'border-indigo-500/80 bg-indigo-500/10 shadow-[0_0_60px_rgba(139,92,246,0.3)] scale-[1.02]' : 'border-white/[0.04] shadow-inner hover:border-indigo-500/40 hover:bg-black/50 hover:shadow-[0_0_30px_rgba(139,92,246,0.1)]'}`}
                            >
                               {/* Internal breathing gradient glow */}
                               <motion.div animate={{ opacity: [0.2, 0.4, 0.2] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.15)__0%,transparent_70%)] pointer-events-none" />

                               <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }} className="w-16 h-16 rounded-[1.25rem] bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(139,92,246,0.2)]">
                                 <ImagePlus className="w-7 h-7 text-indigo-400 drop-shadow-md" />
                               </motion.div>
                               <h3 className="text-sm font-black uppercase tracking-[0.2em] text-white mb-2 shadow-black drop-shadow-xl relative z-10">Mount Target Matrix</h3>
                               <p className="text-[11px] text-white/40 font-medium px-6 leading-relaxed relative z-10">Inject reference image payload.<br/>High clarity inputs synthesize superior structural outputs.</p>
                            </motion.div>
                            <input ref={fileInputRef} type="file" accept="image/*" onChange={(e) => e.target.files && handleFileChange(e.target.files[0])} className="hidden" />
                         </motion.div>
                       )}
                     </AnimatePresence>
                  </div>
              </div>

              {/* ── RIGHT PANE: CONTROL MATRIX (40%) ── */}
              <div className="flex-[4_4_0%] flex flex-col min-w-0 bg-transparent rounded-[1.5rem] p-0 overflow-hidden">
                 <div className="flex-1 w-full flex flex-col overflow-y-auto pr-1 sm:pr-2 custom-scrollbar pb-2">
                   
                   <div className="flex items-center gap-2 mb-6 opacity-80 pt-2 px-2">
                     <Monitor className="w-3.5 h-3.5 text-zinc-500" />
                     <span className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-500">Configuration</span>
                   </div>

                   <div className={`flex flex-col flex-1 transition-opacity duration-500 ${status === 'completed' ? 'hidden' : 'flex'}`}>
                     
                     <div className="mb-8 px-1 mt-2">
                       <div className="flex justify-between items-center mb-4 px-1">
                         <span className="text-[9px] font-black text-zinc-400 tracking-[0.2em] uppercase">Dimensional Matrix</span>
                       </div>
                       <AspectRatioEngine selected={selectedAspect} onChange={setSelectedAspect} quality={selectedQuality} />
                     </div>

                     <div className="mb-6 px-1">
                       <div className="flex justify-between items-center mb-2 px-1">
                         <span className="text-[9px] font-bold text-zinc-400">RESOLUTION TIER</span>
                         {!isPaidUser && <span className="text-[8px] font-black tracking-widest text-[#B8860B] bg-[#B8860B]/10 px-1.5 py-0.5 rounded border border-[#B8860B]/20"><Crown className="w-2 h-2 inline mr-1 -mt-0.5"/>PRO</span>}
                       </div>
                       <SegmentedControl name="quality" options={QUALITY_OPTIONS} selected={selectedQuality} onChange={setSelectedQuality} lockedOptions={!isPaidUser ? ['high', 'ultra'] : []} />
                     </div>

                     <div className="mt-auto px-1 flex flex-col gap-3 pb-2 pt-4">
                       
                       {/* Animated Scan Line Matrix */}
                       <div className="relative p-4 bg-[#080808] border border-white/[0.04] rounded-xl flex items-center justify-between shadow-[inset_0_1px_0_rgba(255,255,255,0.02)] overflow-hidden group">
                         <motion.div animate={{ x: ['-100%', '200%'] }} transition={{ duration: 3, repeat: Infinity, ease: "linear" }} className="absolute top-0 bottom-0 left-0 w-8 bg-gradient-to-r from-transparent via-indigo-500/10 to-transparent pointer-events-none -skew-x-12" />
                         <span className="text-[9px] font-bold text-zinc-500 tracking-[0.1em] uppercase relative z-10">Target Array</span>
                         <span className="text-[11px] font-mono font-black text-indigo-300 tracking-wider relative z-10">{predictedResolution} px</span>
                       </div>

                       <AnimatePresence>
                         {errorMsg && status !== 'failed' && (
                           <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="p-3 rounded-xl bg-red-950/20 border border-red-500/20 flex items-start gap-2 backdrop-blur-xl">
                             <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0 mt-px" />
                             <span className="text-[10px] text-red-400 font-medium leading-snug">{errorMsg}</span>
                           </motion.div>
                         )}
                       </AnimatePresence>
                       
                       {isPaidUser && !hasEnoughCredits && (
                         <div className="p-3 rounded-xl bg-red-950/20 border border-red-500/20 text-center">
                           <span className="text-[10px] text-red-400 font-bold uppercase tracking-wider">Required Core Credit: {creditCostPreview} CR</span>
                         </div>
                       )}

                       <div className="relative mt-2 w-full">
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.96 }}
                            onClick={handleGenerate}
                            disabled={!uploadedImage || status === 'generating' || isLocked || (isPaidUser && !hasEnoughCredits) || isCropping}
                            className={`relative w-full py-4.5 rounded-[1.25rem] font-black text-[11px] sm:text-xs tracking-[0.15em] uppercase flex items-center justify-center gap-2 transition-all duration-300 shadow-[0_10px_30px_rgba(0,0,0,0.5)] overflow-hidden border border-t-[rgba(255,255,255,0.2)]
                              ${(!uploadedImage || status === 'generating' || isLocked || (isPaidUser && !hasEnoughCredits) || isCropping)
                                ? 'bg-[#111] border-white/[0.05] text-white/20 cursor-not-allowed shadow-none'
                                : 'text-white'}`}
                          >
                             {/* Magnetic Plasma Gradient Background */}
                             {uploadedImage && status !== 'generating' && !isLocked && !isCropping && (
                               <motion.div 
                                 animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }} 
                                 transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
                                 className="absolute inset-0 bg-[linear-gradient(270deg,#4f46e5,#3b82f6,#8b5cf6,#4f46e5)] bg-[size:200%_200%] z-[-1]" 
                               />
                             )}

                             {status === 'generating' ? (
                               <><Sparkles className="w-4 h-4 opacity-50" /> Sequencing Phase</>
                             ) : isCropping ? (
                               <><CropIcon className="w-4 h-4 opacity-50" /> Reframe Lock Active</>
                             ) : (
                               <><Target className="w-4 h-4 opacity-100 drop-shadow-md" /> <span className="drop-shadow-md">Execute Protocol</span></>
                             )}
                          </motion.button>
                          
                          {uploadedImage && status !== 'generating' && !isLocked && !isCropping && (
                            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -top-3 -right-2 bg-[#050505] border border-indigo-400/50 text-indigo-300 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md shadow-[0_0_20px_rgba(139,92,246,0.5)] backdrop-blur-md">
                              -{creditCostPreview} CR
                            </motion.div>
                          )}
                       </div>
                     </div>
                   </div>

                   {/* Completed Results Phase */}
                   {status === 'completed' && (
                     <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4, ease: "easeOut" }} className="flex flex-col flex-1 mt-4 px-2">
                        <div className="flex items-center gap-3 p-5 mb-6 bg-indigo-500/10 border border-indigo-500/20 rounded-[1.25rem] shadow-inner relative overflow-hidden">
                          <motion.div animate={{ opacity: [0.3, 0.7, 0.3] }} transition={{ duration: 2, repeat: Infinity }} className="absolute inset-0 bg-gradient-to-r from-indigo-500/0 via-indigo-500/10 to-indigo-500/0 skew-x-12" />
                          <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center shadow-[0_0_30px_rgba(139,92,246,0.8)] shrink-0 relative z-10">
                            <Check className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex flex-col relative z-10">
                            <span className="text-[11px] font-black uppercase tracking-[0.1em] text-indigo-300">Synthesis Complete</span>
                            <span className="text-[10px] text-indigo-400/60 mt-0.5">Asset compiled and ready.</span>
                          </div>
                        </div>

                        <div className="mt-auto flex flex-col gap-3 pb-4">
                          <a 
                            href={resultUrl!} download target="_blank" rel="noopener noreferrer"
                            className="w-full py-4.5 rounded-[1.25rem] bg-white hover:bg-zinc-200 text-black text-[11px] font-black uppercase tracking-[0.15em] flex items-center justify-center gap-2 transition-transform hover:scale-[1.02] shadow-[0_0_30px_rgba(255,255,255,0.2)]"
                          >
                            <Download className="w-4 h-4" /> Extract Asset
                          </a>
                          <button onClick={reset} className="w-full py-4 rounded-[1.25rem] bg-[#0A0A0A] hover:bg-[#111] text-zinc-400 hover:text-white text-[10px] font-bold uppercase tracking-[0.15em] border border-white/[0.05] transition-colors flex items-center justify-center gap-2">
                            <RefreshCw className="w-3.5 h-3.5" /> Initialize New
                          </button>
                        </div>
                     </motion.div>
                   )}

                 </div>
              </div>
            </div>
          </div>
          
          <style dangerouslySetInnerHTML={{__html: `
            .custom-scrollbar::-webkit-scrollbar { width: 4px; }
            .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
            .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }
            .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(139,92,246,0.5); }
          `}} />
        </motion.div>
      </div>
    </div>
  );
}
