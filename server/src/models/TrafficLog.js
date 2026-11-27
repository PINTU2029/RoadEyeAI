import mongoose from "mongoose";

const trafficLogSchema = new mongoose.Schema(
  {
    source: {
      type: {
        type: String,
        enum: ["upload", "url", "webcam", "mobile"],
      },
      value: String,
    },
    vehicleCounts: {
      total: Number,
      byClass: {
        type: Map,
        of: Number,
      },
      byLane: {
        type: Map,
        of: Number,
      },
    },
    prediction: Number,
    accidentDetected: {
      type: Boolean,
      default: false,
    },
    accidentCount: {
      type: Number,
      default: 0,
    },
    accidents: [
      {
        label: String,
        confidence: Number,
        bbox: [Number],
      },
    ],
    density: {
      level: {
        type: String,
        enum: ["LOW", "MEDIUM", "HIGH"],
      },
      score: Number,
    },
    licensePlates: [
      {
        text: String,
        confidence: Number,
        bbox: [Number],
      },
    ],
    helmetViolations: [
      {
        confidence: Number,
        bbox: [Number],
        bikeBBox: [Number],
      },
    ],
    helmetViolationCount: {
      type: Number,
      default: 0,
    },
    signalState: String,
    signalLineY: Number,
    signalDetections: [
      {
        confidence: Number,
        bbox: [Number],
        state: String,
      },
    ],
    violations: {
      type: Number,
      default: 0,
    },
    signalDecision: {
      activeSignal: String,
      greenSeconds: Number,
      redSeconds: Number,
      reason: String,
      emergencyOverride: Boolean,
      source: String,
    },
    alerts: [
      {
        type: {
          type: String,
          enum: ["ACCIDENT", "ACCIDENT_RISK", "VIOLATION", "EMERGENCY", "SYSTEM"],
        },
        severity: {
          type: String,
          enum: ["low", "medium", "high"],
          default: "low",
        },
        message: String,
        metadata: mongoose.Schema.Types.Mixed,
      },
    ],
    fps: Number,
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Expire logs after 2 days (172800 seconds)
trafficLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 172800 });

export const TrafficLog = mongoose.models.TrafficLog || mongoose.model("TrafficLog", trafficLogSchema);
