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
app.use(cors());
app.use(express.json({ limit: "2mb" })); // Allows compressed ~60–120 KB plate photos

// Automatic HTTP error logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const ms = Date.now() - start;
    if (res.statusCode >= 500) {
      logger.error("API", `Server error (${ms}ms)`, {
        route: `${req.method} ${req.originalUrl}`,
        statusCode: res.statusCode,
      });
    } else if (res.statusCode >= 400 && req.originalUrl !== "/api/auth/me") {
      logger.warn("API", `Client error (${ms}ms)`, {
        route: `${req.method} ${req.originalUrl}`,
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