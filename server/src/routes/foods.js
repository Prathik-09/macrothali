import express from "express";
import Food from "../models/Food.js";
import { searchUSDA, searchOpenFoodFacts } from "../services/nutritionApi.js";

const router = express.Router();

// GET /api/foods?q=soya&diet=veg
router.get("/", async (req, res) => {
  try {
    const { q, diet, category } = req.query;
    const filter = {};

    if (q) filter.name = { $regex: q, $options: "i" };
    if (category) filter.category = category;

    if (diet === "vegan") filter.dietType = "vegan";
    else if (diet === "veg") filter.dietType = { $in: ["vegan", "veg"] };
    else if (diet === "egg") filter.dietType = { $in: ["vegan", "veg", "egg"] };
    else if (diet === "non-veg") filter.dietType = { $in: ["vegan", "veg", "egg", "non-veg"] };

    const foods = await Food.find(filter).sort({ category: 1, name: 1 });
    res.json({ count: foods.length, foods });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Helper: exact rupee cost + transparent formula string
function computePrice(pricing, grams) {
  let factor, formulaLabel;
  if (pricing.unit === "kg" || pricing.unit === "L") {
    factor = grams / 1000;
    formulaLabel = `${grams}g ÷ 1000 × ₹${pricing.avgPrice}/${pricing.unit}`;
  } else if (pricing.unit === "dozen") {
    const pcs = grams / 50;
    factor = pcs / 12;
    formulaLabel = `${pcs.toFixed(1)} pcs ÷ 12 × ₹${pricing.avgPrice}/doz`;
  } else if (pricing.unit === "scoop") {
    const scoops = grams / 32;
    factor = scoops;
    formulaLabel = `${scoops.toFixed(1)} scoop × ₹${pricing.avgPrice}`;
  } else {
    factor = grams / 100;
    formulaLabel = `${grams}g × ₹${pricing.avgPrice}`;
  }
  return {
    avgCost: Math.round(pricing.avgPrice * factor),
    minCost: Math.round(pricing.minPrice * factor),
    maxCost: Math.round(pricing.maxPrice * factor),
    formula: formulaLabel,
  };
}
// GET /api/foods/live?q=avocado&source=usda  (or source=off)
router.get("/live", async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    const source = req.query.source === "off" ? "off" : "usda";
    if (q.length < 2) {
      return res.status(400).json({ error: "Enter at least 2 characters in ?q=" });
    }

    const cached = await Food.find({ name: { $regex: q, $options: "i" } }).limit(8);
    if (cached.length > 0) {
      return res.json({ fromCache: true, count: cached.length, foods: cached });
    }

    const liveFoods =
      source === "off" ? await searchOpenFoodFacts(q) : await searchUSDA(q);

    if (liveFoods.length === 0) {
      return res.json({ fromCache: false, count: 0, foods: [] });
    }

    const ops = liveFoods.map((item) => ({
      updateOne: {
        filter: { slug: item.slug },
        update: { $setOnInsert: item },
        upsert: true,
      },
    }));
    await Food.bulkWrite(ops);

    res.json({ fromCache: false, source, count: liveFoods.length, foods: liveFoods });
  } catch (err) {
    res.status(502).json({ error: "Live API lookup failed", details: err.message });
  }
});
// GET /api/foods/:slug/calculate?grams=200
router.get("/:slug/calculate", async (req, res) => {
  try {
    const food = await Food.findOne({ slug: req.params.slug });
    if (!food) return res.status(404).json({ error: "Food not found" });

    const grams = Math.max(1, Number(req.query.grams) || 100);
    const ratio = grams / 100;
    const n = food.nutritionPer100g;

    res.json({
      name: food.name,
      grams,
      source: food.source,
      nutrition: {
        kcal: Math.round(n.kcal * ratio),
        protein: Number((n.protein * ratio).toFixed(1)),
        carbs: Number((n.carbs * ratio).toFixed(1)),
        fat: Number((n.fat * ratio).toFixed(1)),
        fiber: Number((n.fiber * ratio).toFixed(1)),
      },
      price: computePrice(food.pricing, grams),
      priceNote: food.pricing.note,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;