import mongoose from "mongoose";

const alertSchema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    severity: { type: String, enum: ["low", "medium", "high"], default: "medium" },
    message: { type: String, required: true },
    areaCode: { type: String, default: "" },
    targetUserIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    createdBy: { type: String, default: "system" },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

alertSchema.index({ createdAt: -1 });

export const Alert = mongoose.models.Alert || mongoose.model("Alert", alertSchema);
