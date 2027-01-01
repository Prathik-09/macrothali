import express from "express";
import Food from "../models/Food.js";
import { planInputSchema, calculateTargets, buildWeeklyPlan } from "../services/macroEngine.js";
import SavedPlan from "../models/SavedPlan.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

// POST /api/plans/generate
router.post("/generate", async (req, res) => {
  try {
    const parsed = planInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid inputs", details: parsed.error.flatten() });
    }

    const input = parsed.data;
    const targets = calculateTargets(input);

    // Fetch real seeded foods from MongoDB Atlas
    const foods = await Food.find({ source: { $in: ["IFCT 2017", "USDA FDC", "Open Food Facts", "Manual Verified"] } });
    const foodMap = new Map(foods.map((f) => [f.slug, f]));

    const { weeklyPlan, shoppingList, weeklyCost } = buildWeeklyPlan(input, foodMap);

    res.json({
      input,
      targets,
      weeklyCost,
      shoppingList,
      weeklyPlan,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/plans/saved — load this user's saved customized plan
router.get("/saved", requireAuth, async (req, res) => {
  try {
    const doc = await SavedPlan.findOne({ userId: req.userId });
    res.json({ plan: doc?.planData || null, updatedAt: doc?.updatedAt || null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/plans/saved — save/overwrite this user's customized plan
router.post("/saved", requireAuth, async (req, res) => {
  try {
    const { planData } = req.body || {};
    if (!planData || !planData.weeklyPlan) {
      return res.status(400).json({ error: "Invalid planData" });
    }
    const saved = await SavedPlan.findOneAndUpdate(
      { userId: req.userId },
      { $set: { planData } },
      { upsert: true, new: true }
    );
    res.json({ ok: true, updatedAt: saved.updatedAt });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;