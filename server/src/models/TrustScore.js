import mongoose from "mongoose";

const trustScoreSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    score: { type: Number, default: 50 },
    level: { type: String, enum: ["Bronze", "Silver", "Gold", "Traffic Guardian"], default: "Silver" },
    metrics: {
      acceptedCount: { type: Number, default: 0 },
      rejectedCount: { type: Number, default: 0 },
      consistencyIndex: { type: Number, default: 0.8 },
    },
  },
  { timestamps: true }
);

export const TrustScore = mongoose.models.TrustScore || mongoose.model("TrustScore", trustScoreSchema);
