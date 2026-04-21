import { S3Client, ListBucketsCommand } from '@aws-sdk/client-s3';

const s3Client = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

async function checkBuckets() {
  try {
    const data = await s3Client.send(new ListBucketsCommand({}));
    console.log('Successfully connected to R2!');
    console.log('Buckets found on your account:');
    data.Buckets?.forEach(b => console.log(`- ${b.Name}`));
  } catch (error) {
    console.error('Error fetching buckets:', error);
  }
}

checkBuckets();
