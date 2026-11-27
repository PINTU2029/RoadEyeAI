import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: "" },
    passwordHash: { type: String, required: true },
    roles: {
      type: [String],
      enum: ["Citizen", "Admin", "Moderator", "TrafficAuthority"],
      default: ["Citizen"],
    },
    verification: {
      emailVerified: { type: Boolean, default: false },
      phoneVerified: { type: Boolean, default: false },
    },
    security: {
      failedAttempts: { type: Number, default: 0 },
      lockUntil: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model("User", userSchema);
