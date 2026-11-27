import mongoose from "mongoose";

export async function connectDb(mongoUri) {
  try {
    await mongoose.connect(mongoUri);
    console.log("[server] MongoDB connected");
  } catch (error) {
    console.warn("[server] MongoDB not available, continuing without persistence:", error.message);
  }
}
