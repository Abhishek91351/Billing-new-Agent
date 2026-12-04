import express from "express";
import cors from "cors";
import { config, connectDB } from "./config.js";
import itemRoutes from "./routes/items.js";
import billRoutes from "./routes/bills.js";

const app = express();

// Render sits behind a proxy; trust it for correct client IPs/protocol.
app.set("trust proxy", 1);

const vercelPreviewOrigin = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i;

app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server requests and tools without an Origin header.
      if (!origin) return callback(null, true);

      const allowed =
        config.clientOrigins.includes("*") ||
        config.clientOrigins.includes(origin) ||
        (config.allowVercelPreviews && vercelPreviewOrigin.test(origin));

      if (allowed) return callback(null, true);

      return callback(
        Object.assign(new Error(`Origin ${origin} is not allowed by CORS`), { status: 403 })
      );
    }
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => res.json({ ok: true, service: "billing-agent-api" }));
app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/items", itemRoutes);
app.use("/api/bills", billRoutes);

app.use((_req, res) => res.status(404).json({ message: "Not found" }));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Server error" });
});

async function start() {
  await connectDB();
  app.listen(config.port, "0.0.0.0", () => {
    console.log(`Server running on port ${config.port} (${config.nodeEnv})`);
  });
}

start().catch((err) => {
  console.error("Failed to start server", err);
  process.exit(1);
});
