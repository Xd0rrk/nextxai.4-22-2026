/**
 * ─── app/api/image/[genId]/route.ts ──────────────────────────────────────────
 *
 * ISSUE-02: Signed URL proxy for generated images.
 * Images are NO LONGER served from public CDN URLs.
 * Every image request is:
 *   1. Authenticated — user must have a valid JWT.
 *   2. Ownership-checked — user must own the generation record.
 *   3. Redirected via a time-limited presigned R2 URL (1-hour expiry).
 *
 * This allows access to be revoked (e.g., after subscription cancellation)
 * and prevents indefinite public sharing of generated images.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, supabaseAdmin } from '@/lib/supabase-admin';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId:     process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ genId: string }> }
) {
  try {
    // ── Auth ─────────────────────────────────────────────────────────────────
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { genId } = await params;

    // ── ISSUE-02: Ownership check — user must own this generation ────────────
    const { data: gen, error } = await supabaseAdmin
      .from('generations')
      .select('r2_generated_path, status')
      .eq('id', genId)
      .eq('user_id', user.id)   // ownership enforcement
      .single();

    // Return 404 regardless of reason — do NOT confirm whether the record exists
    if (error || !gen || gen.status !== 'completed' || !gen.r2_generated_path) {
      return NextResponse.json({ error: 'Not found.' }, { status: 404 });
    }

    // ── Generate time-limited presigned URL (1-hour expiry) ──────────────────
    const command = new GetObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!,
      Key:    gen.r2_generated_path,
    });

    const signedUrl = await getSignedUrl(r2, command, { expiresIn: 3600 });

    // Redirect client to the signed URL
    return NextResponse.redirect(signedUrl, { status: 302 });

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('[ImageProxy] Error generating signed URL:', msg);
    return NextResponse.json({ error: 'Failed to retrieve image.' }, { status: 500 });
  }
}
