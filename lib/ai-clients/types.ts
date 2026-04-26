/**
 * ─── lib/ai-clients/types.ts ─────────────────────────────────────────────────
 *
 * Shared interface types for the NexTxAi per-model adapter pattern.
 * ARCH-01: Every AI provider implements AIModelClient.
 * Adding a new model = create an adapter + register — no router changes.
 */

export interface AIModelInput {
  systemPrompt: string;       // preset.prompt — never logged, never returned to client
  userInstruction: string;    // built from validated allowlist variables only
  imageBase64: string;        // no data-URI prefix
  mimeType: string;           // validated MIME type from ALLOWED_MIME_TYPES
  width: number;
  height: number;
  temperature?: number;
}

export interface AIModelOutput {
  imageBase64: string;        // raw base64, no data-URI prefix
  mimeType: string;
  modelUsed: string;          // internal model ID — stored in DB audit trail
}

export interface AIModelClient {
  readonly modelId: string;
  generate(input: AIModelInput): Promise<AIModelOutput>;
}
