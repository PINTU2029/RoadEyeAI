import { Router } from "express";
import { requireRoles } from "../middleware/requireRoles.js";
import { Alert } from "../models/Alert.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { Report } from "../models/Report.js";
import { Violation } from "../models/Violation.js";
import { env } from "../config/env.js";
import { enqueueReportProcessing } from "../services/reportQueue.js";

const router = Router();

function resolveMediaUrl(mediaKey, mediaUrl) {
  if (mediaUrl) {
    return String(mediaUrl);
  }
  if (!mediaKey || !env.r2PublicBaseUrl) {
    return "";
  }
  return `${env.r2PublicBaseUrl.replace(/\/$/, "")}/${String(mediaKey).replace(/^\//, "")}`;
}

router.post("/", requireAuth, async (req, res) => {
  const { mediaUrl, mediaKey, latitude, longitude, eventTime, notes, metadata } = req.body || {};
  const resolvedMediaUrl = resolveMediaUrl(mediaKey, mediaUrl);
  if (!resolvedMediaUrl || !latitude || !longitude || !eventTime) {
    return res.status(400).json({
      message: "mediaUrl or mediaKey, latitude, longitude and eventTime are required",
    });
  }

  try {
    const report = await Report.create({
      reporterId: req.user.id,
      mediaKey: mediaKey ? String(mediaKey) : "",
      mediaUrl: resolvedMediaUrl,
      mediaType: resolvedMediaUrl.match(/\.(jpg|jpeg|png|webp)$/i)
        ? "image"
        : resolvedMediaUrl.match(/\.(mp4|mov|avi|mkv)$/i)
          ? "video"
          : "unknown",
      location: {
        latitude: Number(latitude),
        longitude: Number(longitude),
      },
      eventTime: new Date(eventTime),
      notes: notes || "",
      metadata: metadata || {},
      status: "QUEUED",
    });

    await enqueueReportProcessing(String(report._id));

    return res.status(201).json({
      data: {
        id: String(report._id),
        reporterId: String(report.reporterId),
        mediaKey: report.mediaKey,
        mediaUrl: report.mediaUrl,
        location: report.location,
        eventTime: report.eventTime,
        status: report.status,
        createdAt: report.createdAt,
      },
      message: "report queued for async AI validation pipeline",
    });
  } catch (error) {
    return res.status(503).json({ message: `report persistence unavailable: ${error.message}` });
  }
});

router.get("/mine", requireAuth, async (req, res) => {
  try {
    const mine = await Report.find({ reporterId: req.user.id }).sort({ createdAt: -1 }).limit(100).lean();
    return res.json({
      data: mine.map((report) => ({
        id: String(report._id),
        reporterId: String(report.reporterId),
        mediaKey: report.mediaKey,
        mediaUrl: report.mediaUrl,
        annotatedMediaKey: report.annotatedMediaKey,
        annotatedMediaUrl: report.annotatedMediaUrl,
        location: report.location,
        eventTime: report.eventTime,
        notes: report.notes,
        metadata: report.metadata,
        status: report.status,
        decisionReason: report.decisionReason,
        duplicateScore: report.duplicateScore,
        aiResult: report.aiResult,
        createdAt: report.createdAt,
      })),
    });
  } catch (error) {
    return res.status(503).json({
      message: `report listing unavailable: ${error.message}`,
      data: [],
    });
  }
});

router.get(
  "/review",
  requireAuth,
  requireRoles("Moderator", "Admin", "TrafficAuthority"),
  async (req, res) => {
    const allowedStatus = new Set(["ALL", "NEEDS_REVIEW", "QUEUED", "PROCESSING", "ACCEPT", "REJECT"]);
    const requested = String(req.query.status || "ALL");
    const status = allowedStatus.has(requested) ? requested : "ALL";
    const filter = status === "ALL" ? {} : { status };
    const reports = await Report.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    return res.json({
      data: reports.map((report) => ({
        id: String(report._id),
        reporterId: String(report.reporterId),
        mediaKey: report.mediaKey,
        mediaUrl: report.mediaUrl,
        annotatedMediaKey: report.annotatedMediaKey,
        annotatedMediaUrl: report.annotatedMediaUrl,
        location: report.location,
        notes: report.notes,
        status: report.status,
        decisionReason: report.decisionReason,
        aiResult: report.aiResult,
        eventTime: report.eventTime,
        createdAt: report.createdAt,
      })),
    });

  }
);

router.patch(
  "/:id/decision",
  requireAuth,
  requireRoles("Moderator", "Admin", "TrafficAuthority"),
  async (req, res) => {
    const { status, reason } = req.body || {};
    const allowed = new Set(["ACCEPT", "REJECT", "NEEDS_REVIEW"]);
    if (!allowed.has(String(status))) {
      return res.status(400).json({ message: "invalid decision status" });
    }

    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: "report not found" });
    }

    report.status = String(status);
    report.decisionReason = reason ? String(reason) : "manual moderator decision";
    await report.save();

    if (report.status === "ACCEPT") {
      const exists = await Violation.findOne({ reportId: report._id }).select("_id").lean();
      if (!exists) {
        await Violation.create({
          reportId: report._id,
          reporterId: report.reporterId,
          type: report.aiResult?.violationType || "UNKNOWN",
          confidence: report.aiResult?.confidence || 0,
          plateMasked: report.aiResult?.detectedPlate
            ? `${report.aiResult.detectedPlate.slice(0, 2)}******`
            : "",
          severity: (report.aiResult?.confidence || 0) >= 0.9 ? "high" : "medium",
          status: "VERIFIED",
        });
      }
      await Alert.create({
        type: "VIOLATION",
        severity: "high",
        message: "A report has been manually verified by a moderator.",
        targetUserIds: [report.reporterId],
        metadata: { reportId: String(report._id), moderatorId: req.user.id },
        createdBy: "moderation",
      });
    }

    return res.json({
      data: {
        id: String(report._id),
        status: report.status,
        decisionReason: report.decisionReason,
      },
    });
  }
);

router.get(
  "/stats",
  requireAuth,
  requireRoles("Moderator", "Admin", "TrafficAuthority"),
  async (req, res) => {
    try {
      const stats = await Report.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]);
      const formatted = stats.reduce((acc, curr) => {
        acc[curr._id] = curr.count;
        return acc;
      }, {});
      return res.json({ data: formatted });
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  }
);

export default router;

