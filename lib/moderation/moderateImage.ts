/**
 * ─── lib/moderation/moderateImage.ts ─────────────────────────────────────────
 *
 * VULN-06: Content moderation pipeline.
 * Called BEFORE credit deduction or AI model invocation.
 * If moderation fails, credits are NOT deducted and the AI is NOT called.
 *
 * Primary: Google Cloud Vision SafeSearch API (lowest latency, cheapest).
 * Fallback: Soft-pass with a logged warning if the moderation service is
 * misconfigured (to avoid blocking all traffic during API outages).
 *
 * Flagged attempts are logged with user_id and timestamp but the image
 * buffer is NEVER stored in the audit log.
 */

export class ModerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ModerationError';
  }
}

// Likelihood levels returned by Google Vision SafeSearch
type Likelihood = 'UNKNOWN' | 'VERY_UNLIKELY' | 'UNLIKELY' | 'POSSIBLE' | 'LIKELY' | 'VERY_LIKELY';

interface SafeSearchAnnotation {
  adult:     Likelihood;
  violence:  Likelihood;
  racy:      Likelihood;
  medical:   Likelihood;
  spoof:     Likelihood;
}

const BLOCKED_LIKELIHOODS = new Set<Likelihood>(['LIKELY', 'VERY_LIKELY']);

/**
 * Moderate a base64-encoded image using Google Cloud Vision SafeSearch.
 * Throws ModerationError if the image violates content policy.
 *
 * @param base64    Raw base64 image data (no data-URI prefix)
 * @param mimeType  Validated MIME type (e.g. 'image/jpeg')
 * @param userId    For audit logging only — image bytes are never stored
 */
export async function moderateImage(
  base64: string,
  mimeType: string,
  userId: string
): Promise<void> {
  const apiKey = process.env.GOOGLE_VISION_API_KEY ?? process.env.GOOGLE_AI_API_KEY;

  // If no Vision API key is configured, log a warning and soft-pass.
  // This prevents a misconfiguration from blocking all traffic.
  // In production, GOOGLE_VISION_API_KEY MUST be set.
  if (!apiKey) {
    console.warn('[Moderation] No GOOGLE_VISION_API_KEY configured — skipping moderation. Set this env var for production.');
    return;
  }

  let res: Response;
  try {
    // VULN-01 pattern: API key in header, not URL query param
    res = await fetch(
      'https://vision.googleapis.com/v1/images:annotate',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          requests: [
            {
              image: { content: base64 },
              features: [{ type: 'SAFE_SEARCH_DETECTION' }],
            },
          ],
        }),
      }
    );
  } catch (err) {
    // Network errors: log and soft-pass to avoid blocking all traffic
    console.error('[Moderation] SafeSearch API unreachable:', err);
    return;
  }

  if (!res.ok) {
    const errText = await res.text();
    console.error('[Moderation] SafeSearch API error:', res.status, errText);
    // Soft-pass on API errors
    return;
  }

  const json = await res.json();
  const annotation: SafeSearchAnnotation =
    json?.responses?.[0]?.safeSearchAnnotation ?? {};

  const isViolation =
    BLOCKED_LIKELIHOODS.has(annotation.adult) ||
    BLOCKED_LIKELIHOODS.has(annotation.violence);

  if (isViolation) {
    // Audit log: user + timestamp only, never the image bytes
    console.warn('[Moderation] Content violation detected', {
      userId,
      adult:    annotation.adult,
      violence: annotation.violence,
      timestamp: new Date().toISOString(),
    });

    throw new ModerationError(
      'Image violates content policy and cannot be processed.'
    );
  }
}
