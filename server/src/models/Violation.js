import mongoose from "mongoose";

const violationSchema = new mongoose.Schema(
  {
    reportId: { type: mongoose.Schema.Types.ObjectId, ref: "Report", required: true, index: true },
    reporterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, required: true },
    confidence: { type: Number, default: 0 },
    plateMasked: { type: String, default: "" },
    plateRawEncrypted: { type: String, default: "" },
    severity: { type: String, enum: ["low", "medium", "high"], default: "medium" },
    status: { type: String, enum: ["OPEN", "VERIFIED", "DISMISSED"], default: "OPEN" },
  },
  { timestamps: true }
);

export const Violation = mongoose.models.Violation || mongoose.model("Violation", violationSchema);
