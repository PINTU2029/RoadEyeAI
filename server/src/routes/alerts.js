import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { Alert } from "../models/Alert.js";
import { getHistory } from "../services/trafficStore.js";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const alerts = await Alert.find({
      $and: [
        { $or: [{ targetUserIds: req.user.id }, { targetUserIds: { $size: 0 } }] },
        { $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    if (alerts.length > 0) {
      return res.json({
        data: alerts.map((alert) => ({
          id: String(alert._id),
          type: alert.type,
          message: alert.message,
          severity: alert.severity,
          timestamp: alert.createdAt,
          metadata: alert.metadata || {},
        })),
      });
    }
  } catch {
    // fallback to realtime telemetry alerts
  }

  const history = getHistory(50);
  const realtimeAlerts = history
    .flatMap((item) => item?.alerts || [])
    .slice(0, 10)
    .map((alert, index) => ({
      id: `ingest-${index}`,
      type: alert.type || "SYSTEM",
      message: alert.message || "Traffic condition update",
      severity: alert.severity || "low",
      timestamp: new Date().toISOString(),
    }));

  return res.json({
    data:
      realtimeAlerts.length > 0
        ? realtimeAlerts
        : [
            {
              id: "fallback-1",
              type: "CONGESTION",
              message: "High congestion predicted near Ring Road between 18:00 and 20:00.",
              severity: "medium",
              timestamp: new Date().toISOString(),
            },
          ],
  });
});

export default router;
