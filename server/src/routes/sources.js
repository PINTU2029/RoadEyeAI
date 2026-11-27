import fs from "fs";
import path from "path";
import { Router } from "express";
import multer from "multer";
import {
  claimNextSourceJob,
  clearSourceJobs,
  completeSourceJob,
  enqueueSourceJob,
  failSourceJob,
  getActiveSource,
  getLatestMobileFrame,
  getSourceControlState,
  setActiveSource,
  updateModelFlags,
} from "../services/trafficStore.js";
import { Report } from "../models/Report.js";
import { isConfigured, uploadPublicObject } from "../services/r2Service.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();
const uploadDir = path.resolve(process.cwd(), "uploads");
const annotatedDir = path.resolve(uploadDir, "annotated");

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/\s+/g, "_");
    cb(null, `${Date.now()}-${safe}`);
  },
});

const upload = multer({ storage });

function persistActiveSource(source) {
  setActiveSource(source);
  const runtimeDir = path.resolve(process.cwd(), "runtime");
  fs.mkdirSync(runtimeDir, { recursive: true });
  fs.writeFileSync(path.join(runtimeDir, "active-source.json"), JSON.stringify(source, null, 2));
}

function enqueueAndPersist(source) {
  const job = enqueueSourceJob(source);
  persistActiveSource(source);
  return job;
}

function extensionFromMime(mimeType) {
  if (!mimeType) return "jpg";
  if (mimeType.includes("png")) return "png";
  if (mimeType.includes("webp")) return "webp";
  return "jpg";
}

async function storeAnnotatedFrame({ reportId, base64, mimeType }) {
  const buffer = Buffer.from(base64, "base64");
  const extension = extensionFromMime(mimeType);
  const filename = `${reportId}-${Date.now()}.${extension}`;

  if (isConfigured()) {
    const key = `reports/annotated/${filename}`;
    const uploaded = await uploadPublicObject({
      key,
      body: buffer,
      contentType: mimeType || "image/jpeg",
    });

    return {
      key: uploaded.key,
      url: uploaded.publicUrl || "",
    };
  }

  fs.mkdirSync(annotatedDir, { recursive: true });
  const filePath = path.join(annotatedDir, filename);
  fs.writeFileSync(filePath, buffer);
  return {
    key: `uploads/annotated/${filename}`,
    url: `/uploads/annotated/${filename}`,
  };
}

router.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "file is required" });
  }

  const isImage = req.file.mimetype.startsWith("image/");
  const source = {
    type: isImage ? "image" : "upload",
    value: `uploads/${req.file.filename}`,
    originalName: req.file.originalname,
  };

  const job = enqueueAndPersist(source);
  return res.json({ ok: true, source, job });
});

router.post("/url", (req, res) => {
  const { url } = req.body || {};
  if (!url) {
    return res.status(400).json({ error: "url is required" });
  }

  const source = {
    type: "url",
    value: url,
  };

  const job = enqueueAndPersist(source);
  return res.json({ ok: true, source, job });
});

router.post("/webcam", (_req, res) => {
  const source = {
    type: "webcam",
    value: "1",
  };

  const job = enqueueAndPersist(source);
  return res.json({ ok: true, source, job });
});

router.post("/mobile", (_req, res) => {
  const source = {
    type: "mobile",
    value: "browser",
  };

  const job = enqueueAndPersist(source);
  return res.json({ ok: true, source, job });
});

router.get("/mobile/frame", (_req, res) => {
  const frame = getLatestMobileFrame();
  if (!frame?.buffer) {
    return res.status(204).end();
  }

  res.setHeader("Content-Type", frame.mimeType || "image/jpeg");
  res.setHeader("Cache-Control", "no-store");
  if (frame.receivedAt) {
    res.setHeader("X-Frame-Ts", frame.receivedAt);
  }
  return res.status(200).send(frame.buffer);
});

router.get("/active", (_req, res) => {
  return res.json({ activeSource: getActiveSource() });
});

router.get("/control", (_req, res) => {
  return res.json(getSourceControlState());
});

router.patch("/control", requireAuth, (req, res) => {
  const { modelFlags } = req.body || {};
  const next = updateModelFlags(modelFlags || {});
  return res.json({ ok: true, modelFlags: next });
});

router.get("/jobs/next", (_req, res) => {
  const job = claimNextSourceJob();
  if (!job) {
    return res.json({ job: null });
  }
  return res.json({ job });
});

router.post("/jobs/:jobId/complete", (req, res) => {
  const { jobId } = req.params;
  const completed = completeSourceJob(jobId, req.body?.result || null);
  if (!completed) {
    return res.status(404).json({ error: "job not found" });
  }
  persistActiveSource(null);
  const result = req.body?.result || {};
  if (completed.source?.kind === "report-annotation" && completed.source?.reportId && result?.annotatedFrame) {
    storeAnnotatedFrame({
      reportId: completed.source.reportId,
      base64: result.annotatedFrame,
      mimeType: result.frameMime || "image/jpeg",
    })
      .then((stored) => {
        const update = {
          annotatedMediaKey: stored.key,
          annotatedMediaUrl: stored.url,
        };
        if (result.plateText) {
          update["aiResult.detectedPlate"] = String(result.plateText);
        }
        return Report.findByIdAndUpdate(completed.source.reportId, update);
      })
      .catch((error) => {
        console.warn("[sources] failed to persist annotation:", error.message);
      });
  }
  return res.json({ ok: true, job: completed });
});

router.post("/jobs/:jobId/fail", (req, res) => {
  const { jobId } = req.params;
  const failed = failSourceJob(jobId, req.body?.error || "processing failed");
  if (!failed) {
    return res.status(404).json({ error: "job not found" });
  }
  persistActiveSource(null);
  return res.json({ ok: true, job: failed });
});

router.post("/clear", (_req, res) => {
  clearSourceJobs();
  persistActiveSource(null);
  return res.json({ ok: true, message: "active source cleared" });
});

export default router;
