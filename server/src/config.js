import "dotenv/config";
import mongoose from "mongoose";

function parseOrigins(value) {
  return String(value || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export const config = Object.freeze({
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || "",
  clientOrigins: parseOrigins(
    process.env.CLIENT_ORIGIN ||
      process.env.CLIENT_ORIGINS ||
      "http://localhost:5173,http://127.0.0.1:5173"
  ),
  allowVercelPreviews:
    String(process.env.ALLOW_VERCEL_PREVIEWS ?? "true").toLowerCase() !== "false"
});

export async function connectDB(uri = config.mongoUri) {
  if (!uri) throw new Error("MONGODB_URI is required");
  await mongoose.connect(uri);
  console.log("MongoDB connected");
}
