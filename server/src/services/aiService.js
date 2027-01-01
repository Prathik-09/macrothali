import { z } from "zod";
import Food from "../models/Food.js";
import { calcItemStats } from "./macroEngine.js";
import { generateWithRouter } from "./llmRouter.js";

const swapOutputSchema = z.object({
  title: z.string(),
  reason: z.string(),
  items: z
    .array(
      z.object({
        slug: z.string(),
        grams: z.number().min(10).max(500),
      })
    )
    .min(1)
    .max(6),
});

// 1. Guide Bot -> fast route (Groq 8B -> Groq 70B -> Gemini)
export async function askGuideBot(question) {
  const { text } = await generateWithRouter({
    task: "fast",
    prompt: question,
    systemInstruction: `You are MacroThali Guide Bot, a friendly helper for a free gym meal-planning website.
Keep answers under 3 short sentences, plain English, zero jargon.
Website facts:
- Clicking the MacroThali logo returns to the Landing Page (no Home link in navbar).
- Tabs: Set My Goal, My Diet Plan (remove/swap/add foods, adjust grams & Save Plan to account), Food & Prices (IFCT seeded + live USDA/Open Food Facts), Shopping List (grams ÷ 1000 × ₹/kg formula), Ask AI Chef, Progress (private per logged-in user).
- Creatine (3-5g/day) has 0 kcal and may hold 1-2 kg muscle water initially.`,
  });

  return text;
}

// 2. Meal Swapper -> structured route (Gemini -> Groq 70B -> Groq 8B)
export async function swapMealWithAI({ request, dietType = "veg", targetKcal = 550, targetProtein = 35 }) {
  const allowedDiets =
    dietType === "vegan"
      ? ["vegan"]
      : dietType === "veg"
      ? ["vegan", "veg"]
      : dietType === "egg"
      ? ["vegan", "veg", "egg"]
      : ["vegan", "veg", "egg", "non-veg"];

  const foods = await Food.find({
    dietType: { $in: allowedDiets },
    "pricing.avgPrice": { $gt: 0 },
  });
  const foodMap = new Map(foods.map((f) => [f.slug, f]));

  const catalog = foods
    .map(
      (f) =>
        `${f.slug}: ${f.name} (${f.nutritionPer100g.kcal} kcal, ${f.nutritionPer100g.protein}g P per 100g, ₹${f.pricing.avgPrice}/${f.pricing.unit})`
    )
    .join("\n");

  const prompt = `User wants a meal swap: "${request}"
Target: ~${targetKcal} kcal and ~${targetProtein}g protein.
Allowed foods (USE ONLY THESE EXACT SLUGS):
${catalog}

Return ONLY valid JSON matching:
{ "title": "Short meal name", "reason": "1 sentence why it fits", "items": [{ "slug": "exact-slug", "grams": 100 }] }`;

  const { text, provider } = await generateWithRouter({
    task: "structured",
    prompt,
    systemInstruction: "You are a sports nutrition assistant. Respond with strict valid JSON only, no markdown fences.",
    jsonMode: true,
  });

  const cleanJson = text.replace(/```json|```/g, "").trim();
  const raw = JSON.parse(cleanJson);
  const parsed = swapOutputSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error("AI returned invalid meal JSON structure — please retry.");
  }

  const verifiedItems = parsed.data.items
    .filter((it) => foodMap.has(it.slug))
    .map((it) => calcItemStats(foodMap.get(it.slug), Math.round(it.grams)));

  if (verifiedItems.length === 0) {
    throw new Error("AI did not match any verified database foods — please retry.");
  }

  const totals = verifiedItems.reduce(
    (acc, it) => ({
      kcal: acc.kcal + it.kcal,
      protein: Number((acc.protein + it.protein).toFixed(1)),
      fiber: Number((acc.fiber + (it.fiber || 0)).toFixed(1)),
      avgCost: acc.avgCost + it.avgCost,
      minCost: acc.minCost + it.minCost,
      maxCost: acc.maxCost + it.maxCost,
    }),
    { kcal: 0, protein: 0, fiber: 0, avgCost: 0, minCost: 0, maxCost: 0 }
  );

  return {
    title: parsed.data.title,
    reason: parsed.data.reason,
    items: verifiedItems,
    totals,
    verifiedBy: `MongoDB + macroEngine (${provider})`,
  };
}