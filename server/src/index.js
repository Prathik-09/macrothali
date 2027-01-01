import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import foodsRouter from "./routes/foods.js";
import plansRouter from "./routes/plans.js";
import aiRouter from "./routes/ai.js";
import progressRouter from "./routes/progress.js";
import contactRouter from "./routes/contact.js";
import authRouter from "./routes/auth.js";
import logsRouter from "./routes/logs.js";
import { logger } from "./services/logger.js";

dotenv.config();

const app = express();

// Required on Render so req.ip sees real visitor IPs (fixes plate-scan daily limit!)
app.set("trust proxy", 1);

const allowedOrigins = [
  "http://localhost:5173",
  "https://YOUR-APP.vercel.app", // <-- Replace with your real Vercel URL (no trailing /)
  ...(process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(",").map((s) => s.trim())
    : []),
];

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error("Not allowed by CORS"));
    },
  })
);

app.use(express.json({ limit: "2mb" }));

// Automatic HTTP error logger (masks ?key= secrets)
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const ms = Date.now() - start;
    const safeUrl = req.originalUrl.replace(/([?&]key=)[^&]+/gi, "$1***REDACTED***");
    if (res.statusCode >= 500) {
      logger.error("API", `Server error (${ms}ms)`, {
        route: `${req.method} ${safeUrl}`,
        statusCode: res.statusCode,
      });
    } else if (res.statusCode >= 400 && req.originalUrl !== "/api/auth/me") {
      logger.warn("API", `Client error (${ms}ms)`, {
        route: `${req.method} ${safeUrl}`,
        statusCode: res.statusCode,
      });
    }
  });
  next();
});

app.get("/api/health", (req, res) => {
  res.json({ ok: true, app: "MacroThali API", time: new Date().toISOString() });
});

app.use("/api/auth", authRouter);
app.use("/api/foods", foodsRouter);
app.use("/api/plans", plansRouter);
app.use("/api/ai", aiRouter);
app.use("/api/progress", progressRouter);
app.use("/api/contact", contactRouter);
app.use("/api/logs", logsRouter);

// Final error handler
app.use((err, req, res, next) => {
  logger.error("API", "Unhandled error", { details: err.message });
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === "production" ? "Something went wrong." : err.message,
  });
});

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    logger.info("DB", "MongoDB connected successfully");
    app.listen(PORT, () => logger.info("SYSTEM", `Server listening on port ${PORT}`));
  })
  .catch((err) => {
    logger.error("DB", "Failed to start server", { details: err.message });
    process.exit(1);
  });

process.on("unhandledRejection", (err) => {
  logger.error("SYSTEM", "Unhandled Promise Rejection", { details: err?.message || String(err) });
});