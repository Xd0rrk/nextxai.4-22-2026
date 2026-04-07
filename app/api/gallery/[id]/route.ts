import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, supabaseAdmin } from '@/lib/supabase-admin';
import { S3Client, DeleteObjectCommand } from '@aws-sdk/client-s3';

const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify ownership and get R2 path — RLS also enforces this on the DB side
    const { data: gen } = await supabaseAdmin
      .from('generations')
      .select('id, r2_generated_path, user_id')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (!gen) {
      return NextResponse.json({ error: 'Generation not found' }, { status: 404 });
    }

    // Delete from R2 if path exists
    if (gen.r2_generated_path) {
      try {
        await r2.send(new DeleteObjectCommand({
          Bucket: process.env.R2_BUCKET_NAME!,
          Key: gen.r2_generated_path,
        }));
      } catch (r2Err) {
        console.warn('R2 deletion warning (non-fatal):', r2Err);
      }
    }

    // Delete from Supabase
    await supabaseAdmin.from('generations').delete().eq('id', id);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('Gallery delete error:', msg);
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 });
  }
}
