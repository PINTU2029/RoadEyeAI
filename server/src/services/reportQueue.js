import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { env } from "../config/env.js";
import { processReportById } from "./reportProcessingService.js";

const queueName = "report-processing";
let queue = null;
let worker = null;
let redis = null;
let fallbackMode = false;

function canUseRedis() {
  return Boolean(env.redisUrl);
}

export async function initReportQueue() {
  if (!canUseRedis()) {
    fallbackMode = true;
    console.warn("[queue] REDIS_URL not set, using inline fallback processing");
    return;
  }

  try {
    redis = new IORedis(env.redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
    });

    queue = new Queue(queueName, { connection: redis });
    worker = new Worker(
      queueName,
      async (job) => {
        await processReportById(job.data.reportId);
      },
      { connection: redis }
    );

    worker.on("failed", (job, error) => {
      console.error(`[queue] job failed ${job?.id || "unknown"}:`, error.message);
    });
    console.log("[queue] BullMQ worker started");
  } catch (error) {
    fallbackMode = true;
    console.warn("[queue] BullMQ init failed, using inline fallback:", error.message);
  }
}

export async function enqueueReportProcessing(reportId) {
  if (!reportId) return;
  if (fallbackMode || !queue) {
    await processReportById(reportId);
    return;
  }
  await queue.add("process-report", { reportId }, { attempts: 3, backoff: { type: "exponential", delay: 800 } });
}
