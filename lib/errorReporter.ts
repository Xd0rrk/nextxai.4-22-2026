/**
 * ─── lib/errorReporter.ts ────────────────────────────────────────────────────
 *
 * ISSUE-01: Sanitize sensitive data before sending to error reporting services.
 * The preset system prompt, API keys, and base64 image data must NEVER appear
 * in Sentry, Datadog, or any external error reporting payload.
 */

// Keys that must be redacted from any error reporting context object
const SENSITIVE_KEYS = new Set([
  'prompt',
  'system_instruction',
  'systemPrompt',
  'hiddenPrompt',
  'userInstruction',
  'apiKey',
  'base64',
  'imageBase64',
  'referenceImageBase64',
  'image_url',    // can contain base64 data URIs
  'image_data',   // base64 output data
  'GOOGLE_AI_API_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'R2_SECRET_ACCESS_KEY',
  'SEEDREAM_API_KEY',
]);

/**
 * Recursively sanitize an object for safe transmission to error reporters.
 * Removes all keys that match SENSITIVE_KEYS at any nesting depth.
 *
 * Usage:
 *   Sentry.captureException(err, { extra: sanitizeForReporting(context) });
 */
export function sanitizeForReporting(
  obj: Record<string, unknown>
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(obj)
      .filter(([k]) => !SENSITIVE_KEYS.has(k))
      .map(([k, v]) => {
        if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
          return [k, sanitizeForReporting(v as Record<string, unknown>)];
        }
        // Truncate very long strings (possible base64 payloads that slipped through)
        if (typeof v === 'string' && v.length > 200) {
          return [k, `[TRUNCATED:${v.length}chars]`];
        }
        return [k, v];
      })
  );
}

/**
 * Log an error with sanitized context.
 * Use this instead of console.error with raw context objects.
 */
export function logError(
  label: string,
  error: unknown,
  context?: Record<string, unknown>
): void {
  const msg = error instanceof Error ? error.message : String(error);
  const safeContext = context ? sanitizeForReporting(context) : {};
  console.error(`[${label}]`, msg, Object.keys(safeContext).length ? safeContext : '');
}
