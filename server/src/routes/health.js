import { Router } from "express";
import { env } from "../config/env.js";

const router = Router();

router.get("/health", (_req, res) => {
  const r2Configured = Boolean(
    env.r2Endpoint && 
    env.r2Bucket && 
    env.r2AccessKeyId && 
    env.r2SecretAccessKey
  );
  
  res.json({ 
    ok: true, 
    service: "smart-traffic-server", 
    timestamp: new Date().toISOString(),
    config: {
      mongoUri: env.mongoUri ? "configured" : "not configured",
      r2: r2Configured ? "configured" : "not configured (optional)",
      redis: env.redisUrl ? "configured" : "not configured (optional)",
      aiAdapter: env.aiAdapterUrl ? "configured" : "not configured (optional)",
    }
  });
});

export default router;
