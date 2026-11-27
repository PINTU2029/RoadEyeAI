import crypto from "crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../config/env.js";

function isConfigured() {
  return Boolean(env.r2Endpoint && env.r2Bucket && env.r2AccessKeyId && env.r2SecretAccessKey);
}

function createClient() {
  return new S3Client({
    region: "auto",
    endpoint: env.r2Endpoint,
    credentials: {
      accessKeyId: env.r2AccessKeyId,
      secretAccessKey: env.r2SecretAccessKey,
    },
  });
}

function sanitizeExtension(extension = "") {
  const cleaned = String(extension).replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  if (!cleaned) return "bin";
  return cleaned.slice(0, 8);
}

function buildPublicUrl(key) {
  if (!env.r2PublicBaseUrl) return "";
  return `${env.r2PublicBaseUrl.replace(/\/$/, "")}/${key}`;
}

export async function uploadPublicObject({ key, body, contentType }) {
  if (!isConfigured()) {
    throw new Error("R2 is not configured");
  }

  const client = createClient();
  const command = new PutObjectCommand({
    Bucket: env.r2Bucket,
    Key: key,
    Body: body,
    ContentType: contentType || "application/octet-stream",
  });

  await client.send(command);
  return {
    key,
    publicUrl: buildPublicUrl(key),
  };
}

export async function generateSignedUpload({ userId, contentType, extension }) {
  if (!isConfigured()) {
    throw new Error("R2 is not configured");
  }

  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");
  const key = `citizen/${userId}/${yyyy}/${mm}/${dd}/${crypto.randomUUID()}.${sanitizeExtension(extension)}`;

  const client = createClient();
  const command = new PutObjectCommand({
    Bucket: env.r2Bucket,
    Key: key,
    ContentType: contentType || "application/octet-stream",
  });

  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: env.r2SignedUrlTtlSeconds,
  });

  return {
    key,
    uploadUrl,
    publicUrl: buildPublicUrl(key),
    expiresIn: env.r2SignedUrlTtlSeconds,
    method: "PUT",
  };
}

export { buildPublicUrl, isConfigured };
