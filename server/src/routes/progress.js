import express from "express";
import { z } from "zod";
import ProgressLog from "../models/ProgressLog.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

// Protect ALL progress routes — zero cross-user leaks!
router.use(requireAuth);

const logSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weightKg: z.number().min(30).max(250),
  waistCm: z.number().min(40).max(200).nullable().optional(),
  waterLiters: z.number().min(0).max(12).optional(),
  steps: z.number().min(0).max(100000).optional(),
  tookCreatine: z.boolean().optional(),
  note: z.string().max(200).optional(),
});

// GET /api/progress — ONLY this user's logs
router.get("/", async (req, res) => {
  try {
    const logs = await ProgressLog.find({ userId: req.userId }).sort({ date: -1 }).limit(60);
    const total = logs.length;
    const latest = logs[0] || null;
    const oldest = logs[total - 1] || null;
    const recent7 = logs.slice(0, 7);
    const avgWeight7 = recent7.length
      ? Number((recent7.reduce((s, l) => s + l.weightKg, 0) / recent7.length).toFixed(2))
      : null;

    let creatineStreak = 0;
    for (const l of logs) {
      if (l.tookCreatine) creatineStreak++;
      else break;
    }

    res.json({
      logs,
      summary: {
        entries: total,
        latestWeight: latest?.weightKg ?? null,
        avgWeight7,
        totalChangeKg:
          latest && oldest && total > 1
            ? Number((latest.weightKg - oldest.weightKg).toFixed(2))
            : 0,
        creatineStreak,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/progress — attach logged-in userId
router.post("/", async (req, res) => {
  try {
    const parsed = logSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid log input", details: parsed.error.flatten() });
    }
    const created = await ProgressLog.create({ ...parsed.data, userId: req.userId });
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/progress/:id — OWASP-safe: checks BOTH _id AND userId!
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await ProgressLog.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!deleted) return res.status(404).json({ error: "Entry not found" });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;