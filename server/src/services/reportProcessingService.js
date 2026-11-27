import { analyzeEvidence } from "../integrations/ai/aiAdapter.js";
import { Alert } from "../models/Alert.js";
import { Report } from "../models/Report.js";
import { TrustScore } from "../models/TrustScore.js";
import { Violation } from "../models/Violation.js";
import { enqueueReportAnnotationJob } from "./trafficStore.js";

function computeDecision(confidence, duplicateScore, metadataOk) {
  if (duplicateScore >= 0.95) {
    return { status: "NEEDS_REVIEW", reason: "duplicate_evidence_detected" };
  }
  if (!metadataOk) {
    return { status: "NEEDS_REVIEW", reason: "metadata_validation_failed" };
  }
  if (confidence >= 0.9) {
    return { status: "NEEDS_REVIEW", reason: "high_confidence_manual_review_required" };
  }
  if (confidence >= 0.75) {
    return { status: "NEEDS_REVIEW", reason: "medium_confidence_manual_review_required" };
  }
  return { status: "NEEDS_REVIEW", reason: "low_confidence_manual_review_required" };
}

function getTrustLevel(score) {
  if (score >= 85) return "Traffic Guardian";
  if (score >= 70) return "Gold";
  if (score >= 40) return "Silver";
  return "Bronze";
}

async function updateTrustScoreForDecision(userId, status) {
  const trust = await TrustScore.findOne({ userId });
  const current = trust || (await TrustScore.create({ userId }));
  const metrics = current.metrics || { acceptedCount: 0, rejectedCount: 0, consistencyIndex: 0.8 };

  if (status === "ACCEPT") metrics.acceptedCount += 1;
  if (status === "REJECT") metrics.rejectedCount += 1;

  const total = Math.max(1, metrics.acceptedCount + metrics.rejectedCount);
  const accuracy = metrics.acceptedCount / total;
  const score = Math.round((accuracy * 70 + metrics.consistencyIndex * 30) * 100);

  current.metrics = metrics;
  current.score = score;
  current.level = getTrustLevel(score);
  await current.save();
}

async function computeDuplicateScore(report) {
  const duplicate = await Report.findOne({
    _id: { $ne: report._id },
    reporterId: report.reporterId,
    mediaUrl: report.mediaUrl,
    createdAt: { $gte: new Date(Date.now() - 6 * 60 * 60 * 1000) },
  })
    .select("_id")
    .lean();
  return duplicate ? 1 : 0;
}

function isMetadataValid(report) {
  const lat = Number(report?.location?.latitude);
  const lng = Number(report?.location?.longitude);
  const hasValidCoordinates = Number.isFinite(lat) && Number.isFinite(lng) && lat <= 90 && lat >= -90 && lng <= 180 && lng >= -180;
  const eventTime = new Date(report.eventTime).getTime();
  const now = Date.now();
  const withinReasonableWindow = Number.isFinite(eventTime) && eventTime <= now + 5 * 60 * 1000 && eventTime >= now - 7 * 24 * 60 * 60 * 1000;
  return hasValidCoordinates && withinReasonableWindow;
}

export async function processReportById(reportId) {
  const report = await Report.findById(reportId);
  if (!report) return null;

  report.status = "PROCESSING";
  await report.save();

  const ai = await analyzeEvidence({ mediaUrl: report.mediaUrl, metadata: report.metadata });
  const duplicateScore = await computeDuplicateScore(report);
  const metadataOk = isMetadataValid(report);
  const decision = computeDecision(ai.confidence, duplicateScore, metadataOk);

  report.aiResult = ai;
  report.duplicateScore = duplicateScore;
  report.status = decision.status;
  report.decisionReason = decision.reason;
  await report.save();

  if (report.mediaType === "image") {
    try {
      enqueueReportAnnotationJob({ reportId: report._id, mediaUrl: report.mediaUrl });
    } catch (error) {
      console.warn("[report-processing] failed to enqueue annotation job:", error.message);
    }
  }

  if (decision.status === "ACCEPT") {
    await Violation.create({
      reportId: report._id,
      reporterId: report.reporterId,
      type: ai.violationType || "UNKNOWN",
      confidence: ai.confidence || 0,
      plateMasked: ai.detectedPlate ? `${ai.detectedPlate.slice(0, 2)}******` : "",
      severity: ai.confidence >= 0.9 ? "high" : "medium",
    });

    await Alert.create({
      type: "VIOLATION",
      severity: ai.confidence >= 0.9 ? "high" : "medium",
      message: `Verified ${ai.violationType || "traffic violation"} near reported location.`,
      targetUserIds: [report.reporterId],
      metadata: { reportId: String(report._id) },
      createdBy: "report-processor",
    });
  }

  await updateTrustScoreForDecision(report.reporterId, decision.status);
  return report;
}
