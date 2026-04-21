export const RESOLUTIONS = {
  '1K': {
    '1:1':  { w: 1024, h: 1024 },
    '16:9': { w: 1344, h: 768  },
    '9:16': { w: 768,  h: 1344 },
    '4:3':  { w: 1152, h: 864  },
    '3:4':  { w: 864,  h: 1152 },
    '3:2':  { w: 1216, h: 832  },
    '2:3':  { w: 832,  h: 1216 },
    '21:9': { w: 1344, h: 576  },   // cinematic ultrawide
    '4:5':  { w: 896,  h: 1120 },   // Instagram portrait
  },
  '2K': {
    '1:1':  { w: 2048, h: 2048 },
    '16:9': { w: 2688, h: 1536 },
    '9:16': { w: 1536, h: 2688 },
    '4:3':  { w: 2304, h: 1728 },
    '3:4':  { w: 1728, h: 2304 },
    '3:2':  { w: 2432, h: 1664 },
    '2:3':  { w: 1664, h: 2432 },
    '21:9': { w: 2688, h: 1152 },   // 2× 1K
    '4:5':  { w: 1792, h: 2240 },   // 2× 1K
  },
  '4K': {
    '1:1':  { w: 4096, h: 4096 },
    '16:9': { w: 5376, h: 3072 },
    '9:16': { w: 3072, h: 5376 },
    '4:3':  { w: 4608, h: 3456 },
    '3:4':  { w: 3456, h: 4608 },
    '3:2':  { w: 4864, h: 3328 },
    '2:3':  { w: 3328, h: 4864 },
    '21:9': { w: 5376, h: 2304 },   // 4× 1K
    '4:5':  { w: 3584, h: 4480 },   // 4× 1K
  }
} as const;

export type ResolutionLevel = keyof typeof RESOLUTIONS;
export type AspectRatio = keyof typeof RESOLUTIONS['1K'];
export type ResolutionDimensions = { w: number; h: number };
