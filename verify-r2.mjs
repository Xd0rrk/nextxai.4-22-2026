import { S3Client, ListObjectsV2Command, HeadBucketCommand } from "@aws-sdk/client-s3";
import { readFileSync } from "fs";

// Parse .env.local manually
const env = {};
readFileSync(".env.local", "utf8").split("\n").forEach(line => {
  const m = line.match(/^([^#=]+)=["']?(.+?)["']?\s*$/);
  if (m) env[m[1].trim()] = m[2].trim();
});

const bucket  = env.R2_BUCKET_NAME;
const account = env.R2_ACCOUNT_ID;
console.log("Bucket:", bucket, "| Account:", account);
console.log("Public domain:", env.NEXT_PUBLIC_R2_PUBLIC_DOMAIN);

const r2 = new S3Client({
  region: "auto",
  endpoint: `https://${account}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY },
});

try {
  await r2.send(new HeadBucketCommand({ Bucket: bucket }));
  console.log("✅ Bucket accessible");
} catch (e) {
  console.log("❌ Bucket not accessible:", e.message);
  process.exit(1);
}

try {
  const res = await r2.send(new ListObjectsV2Command({ Bucket: bucket, MaxKeys: 20 }));
  console.log(`\nObjects (${res.KeyCount ?? 0}):`);
  if (res.Contents?.length) {
    res.Contents.forEach(o => console.log(`  ${o.Key} | ${o.Size}B`));
  } else {
    console.log("  (bucket is empty)");
  }
} catch (e) {
  console.log("❌ List error:", e.message);
}
