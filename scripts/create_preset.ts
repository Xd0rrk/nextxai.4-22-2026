import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function createPreset() {
  const imagePath = `C:/Users/asxsi/.gemini/antigravity/brain/24f612b4-e8ae-4d5a-85ac-a0f0923a243f/media__1776551043553.jpg`;
  
  if (!fs.existsSync(imagePath)) {
    console.error("Image does not exist at path:", imagePath);
    return;
  }
  
  const fileContent = fs.readFileSync(imagePath);
  const objectKey = `thumbnails/cinematic-upscale-${Date.now()}.jpg`;

  console.log('Uploading preset thumbnail...');
  await r2.send(
    new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!,
      Key: objectKey,
      Body: fileContent,
      ContentType: 'image/jpeg',
      CacheControl: 'public, max-age=31536000',
    })
  );

  const thumbUrl = `${process.env.NEXT_PUBLIC_R2_PUBLIC_DOMAIN}/${objectKey}`;
  console.log(`Thumbnail uploaded: ${thumbUrl}`);

  const prompt = `Upgrade the uploaded image into a pristine, ultra-high-definition cinematic version while preserving the subject with absolute fidelity. The person's identity, facial anatomy, expression, body posture, clothing, accessories, environment, framing, and overall composition must remain completely unchanged. Do not modify, reinterpret, replace, or introduce any new visual elements. Reconstruct and refine micro-level details including precise facial contours, authentic skin texture with naturally visible pores, individually defined hair strands, sharp and lifelike eyes, and clean, well-resolved edges throughout the image. Enhance dynamic range, contrast, and dimensional depth using balanced, studio-quality cinematic lighting`;

  console.log('Inserting preset...');
  const { data, error } = await supabaseAdmin.from('presets').insert({
    name: 'Cinematic Upscale Pro',
    slug: 'cinematic-upscale-pro',
    category: 'premium',
    prompt: prompt,
    preferred_model: 'nano-banana-pro',
    fallback_models: ['nano-banana-pro', 'flux-1.1-pro'],
    description: 'Ultra HD cinematic upscale with maximum subject fidelity. Preserves identity while enhancing micro-details.',
    thumb_url: thumbUrl,
    is_active: true,
    sort_order: 10
  });

  if (error) {
    console.error('Error inserting preset:', error);
  } else {
    console.log('Successfully created preset!');
  }
}

createPreset();
