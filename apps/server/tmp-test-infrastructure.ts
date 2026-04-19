import { PrismaClient } from '@prisma/client';
import { S3Client, ListObjectsV2Command } from '@aws-sdk/client-s3';
import 'dotenv/config';

async function testRDS() {
  console.log("--- Testing RDS (PostgreSQL) ---");
  const prisma = new PrismaClient();
  try {
    const result = await prisma.$queryRaw`SELECT 1 as result`;
    console.log("✅ RDS connection SUCCESS!");
    console.log("Result:", result);
  } catch (err: any) {
    console.error("❌ RDS connection FAILED:");
    console.error(err.message);
  } finally {
    await prisma.$disconnect();
  }
}

async function testS3() {
  console.log("\n--- Testing AWS S3 ---");
  const region = process.env.AWS_REGION;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const bucket = process.env.AWS_S3_BUCKET_NAME;

  if (!accessKeyId || !secretAccessKey || !bucket) {
    console.log("⚠️ Missing AWS Credentials in .env (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, or AWS_S3_BUCKET_NAME). Skipping S3 test.");
    return;
  }

  const s3 = new S3Client({
    region: region || "us-east-1",
    credentials: {
      accessKeyId,
      secretAccessKey
    }
  });

  try {
    const command = new ListObjectsV2Command({
      Bucket: bucket,
      MaxKeys: 1
    });
    await s3.send(command);
    console.log("✅ S3 connection SUCCESS!");
    console.log(`Successfully verified access to bucket: ${bucket}`);
  } catch (err: any) {
    console.error("❌ S3 connection FAILED:");
    console.error(err.message);
  }
}

async function main() {
  await testRDS();
  await testS3();
}

main();