/**
 * ─── lib/hooks/useGenerationStatus.ts ────────────────────────────────────────
 *
 * ISSUE-04: Replaces client-side polling every 2 seconds with Supabase Realtime.
 * The hook subscribes to database changes on the generations table for a specific
 * generation ID and updates state when the row transitions to 'completed' or 'failed'.
 *
 * Benefits over polling:
 *   - No 2s delay — update arrives as soon as DB row is updated
 *   - Zero polling load on the server
 *   - Works correctly even when serverless timeout > 30s (queue-based pattern)
 *   - Automatically cleans up subscription on unmount
 *
 * Usage:
 *   const { status, imageUrl, error } = useGenerationStatus(generationId);
 */

'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export type GenerationStatus = 'pending' | 'completed' | 'failed' | null;

export interface UseGenerationStatusResult {
  status:        GenerationStatus;
  imageUrl:      string | null;
  creditsUsed:   number | null;
  processingMs:  number | null;
  errorMessage:  string | null;
  isLoading:     boolean;
}

/**
 * Subscribe to real-time generation status updates.
 *
 * @param generationId  The generation ID to watch. Pass null to disable.
 * @returns             Reactive status, imageUrl, and metadata.
 */
export function useGenerationStatus(
  generationId: string | null
): UseGenerationStatusResult {
  const [status, setStatus]           = useState<GenerationStatus>(null);
  const [imageUrl, setImageUrl]       = useState<string | null>(null);
  const [creditsUsed, setCreditsUsed] = useState<number | null>(null);
  const [processingMs, setProcessing] = useState<number | null>(null);
  const [errorMessage, setError]      = useState<string | null>(null);
  const channelRef                    = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    if (!generationId) return;

    setStatus('pending');
    setImageUrl(null);
    setError(null);

    // Subscribe to Postgres changes on the generations table for this specific row
    const channel = supabase
      .channel(`generation:${generationId}`)
      .on(
        'postgres_changes',
        {
          event:  'UPDATE',
          schema: 'public',
          table:  'generations',
          filter: `id=eq.${generationId}`,
        },
        (payload) => {
          const row = payload.new as {
            status:             string;
            image_url:          string | null;
            credits_used:       number | null;
            processing_time_ms: number | null;
            error_message:      string | null;
          };

          setStatus(row.status as GenerationStatus);

          if (row.status === 'completed') {
            // ISSUE-02: Use the proxy URL, not public R2 URL
            setImageUrl(row.image_url ?? `/api/image/${generationId}`);
            setCreditsUsed(row.credits_used);
            setProcessing(row.processing_time_ms);
          } else if (row.status === 'failed') {
            setError(row.error_message ?? 'Generation failed. Please try again.');
          }
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      // Cleanup: unsubscribe when component unmounts or generationId changes
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [generationId]);

  return {
    status,
    imageUrl,
    creditsUsed,
    processingMs,
    errorMessage,
    isLoading: status === 'pending',
  };
}
