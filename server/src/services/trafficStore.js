import fs from "fs";
import path from "path";

const defaultModelFlags = {
  accidentModelEnabled: true,
  rlModelEnabled: true,
};

const state = {
  activeSource: null,
  sourceJobs: [],
  sourceJobCounter: 0,
  currentSourceJobId: null,
  sourceControlVersion: 0,
  sourceStopRequested: false,
  modelFlags: { ...defaultModelFlags },
  latestMetrics: null,
  history: [],
  mobileFrame: null,
};

export function initStore() {
  try {
    const filePath = path.resolve(process.cwd(), "runtime", "active-source.json");
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, "utf-8");
      state.activeSource = JSON.parse(data);
      console.log("[store] recovered active source from disk");
    }
  } catch (error) {
    console.error("[store] failed to recover active source:", error.message);
  }
}

export function setActiveSource(source) {
  if (!source) {
    state.activeSource = null;
    return;
  }
  state.activeSource = {
    ...source,
    startedAt: new Date().toISOString(),
  };
}

export function getActiveSource() {
  return state.activeSource;
}

export function enqueueSourceJob(source) {
  const now = new Date().toISOString();
  state.sourceJobCounter += 1;
  state.sourceControlVersion += 1;
  state.sourceStopRequested = false;
  const job = {
    id: `src-job-${state.sourceJobCounter}`,
    status: "queued",
    source: {
      ...source,
      enqueuedAt: now,
    },
    createdAt: now,
    startedAt: null,
    completedAt: null,
    failedAt: null,
    result: null,
    error: null,
  };
  state.sourceJobs.push(job);
  return job;
}

export function enqueueReportAnnotationJob({ reportId, mediaUrl }) {
  if (!reportId || !mediaUrl) {
    return null;
  }

  return enqueueSourceJob({
    type: "image",
    value: mediaUrl,
    kind: "report-annotation",
    reportId: String(reportId),
  });
}

export function getSourceControlState() {
  return {
    version: state.sourceControlVersion,
    stopRequested: state.sourceStopRequested,
    currentSourceJobId: state.currentSourceJobId,
    activeSource: state.activeSource,
    modelFlags: { ...state.modelFlags },
  };
}

export function getModelFlags() {
  return { ...state.modelFlags };
}

export function updateModelFlags(update = {}) {
  const next = { ...state.modelFlags };
  if (typeof update.accidentModelEnabled === "boolean") {
    next.accidentModelEnabled = update.accidentModelEnabled;
  }
  if (typeof update.rlModelEnabled === "boolean") {
    next.rlModelEnabled = update.rlModelEnabled;
  }
  state.modelFlags = next;
  state.sourceControlVersion += 1;
  return { ...state.modelFlags };
}

export function claimNextSourceJob() {
  const job = state.sourceJobs.find((item) => item.status === "queued");
  if (!job) {
    return null;
  }

  const now = new Date().toISOString();
  job.status = "in_progress";
  job.startedAt = now;
  state.currentSourceJobId = job.id;
  setActiveSource(job.source);
  return job;
}

export function completeSourceJob(jobId, result = null) {
  const job = state.sourceJobs.find((item) => item.id === jobId);
  if (!job) return null;

  job.status = "completed";
  job.completedAt = new Date().toISOString();
  job.result = result;

  if (state.currentSourceJobId === jobId) {
    state.currentSourceJobId = null;
    setActiveSource(null);
  }
  return job;
}

export function failSourceJob(jobId, error = "processing failed") {
  const job = state.sourceJobs.find((item) => item.id === jobId);
  if (!job) return null;

  job.status = "failed";
  job.failedAt = new Date().toISOString();
  job.error = error;

  if (state.currentSourceJobId === jobId) {
    state.currentSourceJobId = null;
    setActiveSource(null);
  }
  return job;
}

export function clearSourceJobs() {
  state.sourceJobs = [];
  state.currentSourceJobId = null;
  state.sourceControlVersion += 1;
  state.sourceStopRequested = true;
  state.mobileFrame = null;
}

export function setLatestMetrics(metrics) {
  state.latestMetrics = metrics;
  state.history.unshift(metrics);
  if (state.history.length > 1000) {
    state.history.pop();
  }
}

export function clearLatestMetrics() {
  state.latestMetrics = null;
}

export function getLatestMetrics() {
  return state.latestMetrics;
}

export function getHistory(limit = 50) {
  return state.history.slice(0, limit);
}

export function setLatestMobileFrame({ buffer, mimeType }) {
  if (!buffer) return;
  state.mobileFrame = {
    buffer,
    mimeType: mimeType || "image/jpeg",
    receivedAt: new Date().toISOString(),
  };
}

export function getLatestMobileFrame() {
  return state.mobileFrame;
}

export function clearLatestMobileFrame() {
  state.mobileFrame = null;
}
