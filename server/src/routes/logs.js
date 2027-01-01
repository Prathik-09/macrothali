import express from "express";
import SystemLog from "../models/SystemLog.js";

const router = express.Router();

// Protect with ADMIN_KEY (same secret you used for /api/contact!)
function requireAdminKey(req, res, next) {
  if (!process.env.ADMIN_KEY || req.query.key !== process.env.ADMIN_KEY) {
    return res.status(401).json({ error: "Unauthorized — pass ?key=YOUR_ADMIN_KEY" });
  }
  next();
}

// GET /api/logs?key=ADMIN_KEY&date=2026-12-30&level=ERROR&category=AI
router.get("/", requireAdminKey, async (req, res) => {
  try {
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const filter = { date };
    if (req.query.level) filter.level = req.query.level.toUpperCase();
    if (req.query.category) filter.category = req.query.category.toUpperCase();

    const [logs, availableDates] = await Promise.all([
      SystemLog.find(filter).sort({ createdAt: -1 }).limit(200),
      SystemLog.distinct("date"),
    ]);

    const summary = {
      date,
      total: logs.length,
      info: logs.filter((l) => l.level === "INFO").length,
      warn: logs.filter((l) => l.level === "WARN").length,
      error: logs.filter((l) => l.level === "ERROR").length,
      aiRateLimits: logs.filter(
        (l) => l.category === "AI" && /429|quota|rate limit|503/i.test(`${l.message} ${l.details}`)
      ).length,
    };

    res.json({
      summary,
      availableDates: availableDates.sort().reverse(),
      logs,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;