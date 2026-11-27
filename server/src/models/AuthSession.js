import mongoose from "mongoose";

const authSessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    jti: { type: String, required: true, index: true },
    refreshTokenHash: { type: String, required: true },
    userAgent: { type: String, default: "" },
    ip: { type: String, default: "" },
    expiresAt: { type: Date, required: true, index: true },
    revokedAt: { type: Date, default: null },
    revokedReason: { type: String, default: "" },
    lastUsedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

authSessionSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 40 });

export const AuthSession =
  mongoose.models.AuthSession || mongoose.model("AuthSession", authSessionSchema);
