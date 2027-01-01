import express from "express";
import { askGuideBot, swapMealWithAI } from "../services/aiService.js";
import { analyzeOffPlanPlate, checkScanLimit } from "../services/plateCheckService.js";
const router = express.Router();

// POST /api/ai/guide
router.post("/guide", async (req, res) => {
  try {
    const question = (req.body?.question || "").trim();
    if (!question) return res.status(400).json({ error: "Question is required" });
    const answer = await askGuideBot(question);
    res.json({ answer });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai/swap
router.post("/swap", async (req, res) => {
  try {
    const { request, dietType, targetKcal, targetProtein } = req.body || {};
    if (!request?.trim()) return res.status(400).json({ error: "Describe the meal you want" });
    const meal = await swapMealWithAI({
      request: request.trim(),
      dietType,
      targetKcal: Number(targetKcal) || 550,
      targetProtein: Number(targetProtein) || 35,
    });
    res.json(meal);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// POST /api/ai/plate-check — Off-Plan Meal Photo Check (max 5/day/IP)
router.post("/plate-check", async (req, res) => {
  try {
    const limit = checkScanLimit(req.ip || "local");
    if (!limit.allowed) {
      return res.status(429).json({
        error: "Daily free limit reached (5 plate scans/day). Come back tomorrow!",
      });
    }

    const { imageBase64, mimeType, oilLevel, plannedKcal, plannedProtein, plannedFiber } = req.body || {};
    if (!imageBase64) return res.status(400).json({ error: "Please select a meal photo first." });

    const result = await analyzeOffPlanPlate({
      imageBase64,
      mimeType,
      oilLevel,
      plannedKcal: Number(plannedKcal) || 550,
      plannedProtein: Number(plannedProtein) || 35,
      plannedFiber: Number(plannedFiber) || 8,
    });

    res.json({ ...result, scansRemainingToday: limit.remaining });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;