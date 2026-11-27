import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import alertsRouter from "./routes/alerts.js";
import authRouter from "./routes/auth.js";
import dashboardRouter from "./routes/dashboard.js";
import healthRouter from "./routes/health.js";
import buildIngestRouter from "./routes/ingest.js";
import reportsRouter from "./routes/reports.js";
import sourcesRouter from "./routes/sources.js";
import storageRouter from "./routes/storage.js";
import trustRouter from "./routes/trust.js";

export function createApp(io, corsOrigin) {
  const app = express();

  app.use(
    cors({
      origin: corsOrigin,
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true }));

  app.use("/api", healthRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/reports", reportsRouter);
  app.use("/api/storage", storageRouter);
  app.use("/api/trust", trustRouter);
  app.use("/api/alerts", alertsRouter);
  app.use("/api/dashboard", dashboardRouter);
  app.use("/api/sources", sourcesRouter);
  app.use("/api/ingest", buildIngestRouter(io));
  app.use("/uploads", express.static("uploads"));

  return app;
}
