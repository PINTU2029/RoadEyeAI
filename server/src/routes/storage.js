import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../middleware/requireAuth.js";
import { generateSignedUpload } from "../services/r2Service.js";
import { uploadPublicObject } from "../services/r2Service.js";
import { env } from "../config/env.js";

const router = Router();
const memoryUpload = multer({ storage: multer.memoryStorage() });

function safeExtension(name = "") {
  const extension = String(name).includes(".") ? String(name).split(".").pop() : "";
  return extension.replace(/[^a-zA-Z0-9]/g, "").toLowerCase().slice(0, 8) || "bin";
}

function buildReportKey(userId, originalName) {
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `reports/${userId}/${yyyy}/${mm}/${dd}/${suffix}.${safeExtension(originalName)}`;
}

router.post("/r2/upload", requireAuth, memoryUpload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "file is required" });
  }

  try {
    const key = buildReportKey(req.user.id, req.file.originalname);
    const uploaded = await uploadPublicObject({
      key,
      body: req.file.buffer,
      contentType: req.file.mimetype || "application/octet-stream",
    });

    return res.json({
      data: {
        key: uploaded.key,
        url: uploaded.publicUrl || "",
      },
    });
  } catch (error) {
    return res.status(503).json({ message: `r2 upload unavailable: ${error.message}` });
  }
});

router.post("/r2/signed-upload", requireAuth, async (req, res) => {
  const { contentType, extension } = req.body || {};
  if (!contentType) {
    return res.status(400).json({ message: "contentType is required" });
  }

  try {
    const signed = await generateSignedUpload({
      userId: req.user.id,
      contentType: String(contentType),
      extension: extension || "",
    });
    return res.json({ data: signed });
  } catch (error) {
    return res.status(503).json({ message: `r2 signed upload unavailable: ${error.message}` });
  }
});

// Diagnostics endpoint to verify R2 configuration
router.get("/r2/status", async (_req, res) => {
  const isConfigured = Boolean(
    env.r2Endpoint && 
    env.r2Bucket && 
    env.r2AccessKeyId && 
    env.r2SecretAccessKey
  );

  const hasPublicUrl = Boolean(env.r2PublicBaseUrl);

  return res.json({
    data: {
      configured: isConfigured,
      hasPublicUrl,
      diagnostics: {
        r2_endpoint: env.r2Endpoint ? "✓ set" : "✗ missing",
        r2_bucket: env.r2Bucket ? "✓ set" : "✗ missing",
        r2_access_key_id: env.r2AccessKeyId ? "✓ set" : "✗ missing",
        r2_secret_access_key: env.r2SecretAccessKey ? "✓ set" : "✗ missing",
        r2_public_base_url: env.r2PublicBaseUrl ? `✓ ${env.r2PublicBaseUrl}` : "✗ not configured (uploads won't have public URLs)",
      },
      message: isConfigured 
        ? hasPublicUrl 
          ? "R2 is fully configured and ready to use"
          : "R2 is configured but public URLs not set - uploads won't be accessible"
        : "R2 is not configured - signed upload will fail",
    },
  });
});

export default router;
