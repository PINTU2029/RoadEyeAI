import { Router } from "express";
import { TrafficLog } from "../models/TrafficLog.js";
import { getSignalDecision } from "../services/signalLogic.js";
import { clearLatestMetrics, getHistory, getLatestMetrics, setLatestMetrics } from "../services/trafficStore.js";

export default function buildIngestRouter(io) {
  const router = Router();

  router.post("/frame-analysis", async (req, res) => {
    const payload = req.body || {};
    const providedDecision = payload?.signalDecision;
    const signalDecision = providedDecision && (providedDecision.greenSeconds || providedDecision.activeSignal)
      ? providedDecision
      : getSignalDecision({
          densityLevel: payload?.density?.level || "LOW",
          emergencyDetected: Boolean(payload?.emergencyDetected),
        });

    const enriched = {
      ...payload,
      signalDecision,
      timestamp: payload.timestamp || new Date().toISOString(),
    };

    setLatestMetrics(enriched);
    io.emit("telemetry:update", enriched);

    if (Array.isArray(enriched.alerts) && enriched.alerts.length) {
      io.emit("telemetry:alerts", enriched.alerts);
    }

    try {
      await TrafficLog.create(enriched);
    } catch (_error) {
      // Mongo may be unavailable during local demos.
    }

    res.json({ ok: true, signalDecision });
  });

  router.get("/state", (_req, res) => {
    res.json({ latest: getLatestMetrics(), history: getHistory(100) });
  });

  router.delete("/state", (_req, res) => {
    clearLatestMetrics();
    res.status(204).end();
  });

  return router;
}
