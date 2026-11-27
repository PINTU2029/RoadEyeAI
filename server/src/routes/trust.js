import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { TrustScore } from "../models/TrustScore.js";

const router = Router();

router.get("/me", requireAuth, async (req, res) => {
  try {
    const trust = await TrustScore.findOne({ userId: req.user.id }).lean();
    if (!trust) {
      return res.json({
        data: {
          score: 50,
          level: "Silver",
          acceptedReports: 0,
          rejectedReports: 0,
          consistencyFactor: 0.8,
        },
      });
    }

    return res.json({
      data: {
        score: trust.score,
        level: trust.level,
        acceptedReports: trust.metrics?.acceptedCount || 0,
        rejectedReports: trust.metrics?.rejectedCount || 0,
        consistencyFactor: trust.metrics?.consistencyIndex || 0.8,
      },
    });
  } catch (error) {
    return res.status(503).json({
      message: `trust score service unavailable: ${error.message}`,
      data: {
        score: 50,
        level: "Silver",
        acceptedReports: 0,
        rejectedReports: 0,
        consistencyFactor: 0.8,
      },
    });
  }
});

export default router;
