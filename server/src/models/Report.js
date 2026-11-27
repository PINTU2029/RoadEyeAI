import mongoose from "mongoose";

const reportSchema = new mongoose.Schema(
  {
    reporterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    mediaKey: { type: String, default: "" },
    mediaUrl: { type: String, required: true },
    annotatedMediaKey: { type: String, default: "" },
    annotatedMediaUrl: { type: String, default: "" },
    mediaType: { type: String, enum: ["image", "video", "unknown"], default: "unknown" },
    location: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
    },
    eventTime: { type: Date, required: true },
    notes: { type: String, default: "" },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: {
      type: String,
      enum: ["QUEUED", "PROCESSING", "ACCEPT", "REJECT", "NEEDS_REVIEW"],
      default: "QUEUED",
      index: true,
    },
    decisionReason: { type: String, default: "" },
    duplicateScore: { type: Number, default: 0 },
    aiResult: {
      violationType: { type: String, default: "" },
      confidence: { type: Number, default: 0 },
      detectedPlate: { type: String, default: "" },
      raw: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
  },
  { timestamps: true }
);

reportSchema.index({ reporterId: 1, createdAt: -1 });

export const Report = mongoose.models.Report || mongoose.model("Report", reportSchema);
