import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { logger } from "./logger.js";

// Free-tier protection: max 5 scans per IP per day
const dailyCounts = new Map();
const MAX_SCANS_PER_DAY = 5;

export function checkScanLimit(ip) {
  const key = `${new Date().toISOString().slice(0, 10)}:${ip}`;
  const used = dailyCounts.get(key) || 0;
  if (used >= MAX_SCANS_PER_DAY) return { allowed: false, used, remaining: 0 };
  dailyCounts.set(key, used + 1);
  return { allowed: true, used: used + 1, remaining: MAX_SCANS_PER_DAY - (used + 1) };
}

const oilExtraMap = {
  light: { label: "Light oil (1 tsp)", kcal: 45, fat: 5 },
  normal: { label: "Home tadka (2 tsp)", kcal: 90, fat: 10 },
  heavy: { label: "Heavy oil / restaurant (1 tbsp+)", kcal: 135, fat: 15 },
};

const plateSchema = z.object({
  plateSummary: z.string(),
  items: z
    .array(
      z.object({
        name: z.string(),
        estimatedGrams: z.number().min(5).max(800),
        confidence: z.enum(["high", "medium", "low"]),
        kcal: z.number().min(0).max(2000),
        protein: z.number().min(0).max(150),
        fiber: z.number().min(0).max(60),
        carbs: z.number().min(0).max(300),
        fat: z.number().min(0).max(150),
      })
    )
    .min(1)
    .max(10),
  tip: z.string(),
});

export async function analyzeOffPlanPlate({
  imageBase64,
  mimeType = "image/jpeg",
  oilLevel = "normal",
  plannedKcal = 550,
  plannedProtein = 35,
  plannedFiber = 8,
}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is missing in server/.env");

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const ai = new GoogleGenAI({ apiKey: key });

  const prompt = `Identify all foods visible on this meal plate (likely Indian home food or gym meal).
Estimate approximate portion grams honestly using plate/katori/spoon/egg visual cues.
Do NOT include extra cooking oil — our backend adds it separately.
Return ONLY valid JSON:
{
  "plateSummary": "Short 1-line summary of the plate",
  "items": [
    { "name": "Dish name", "estimatedGrams": 150, "confidence": "high|medium|low", "kcal": 180, "protein": 10, "fiber": 4, "carbs": 25, "fat": 3 }
  ],
  "tip": "1 short practical gym tip"
}`;

  const res = await ai.models.generateContent({
    model,
    contents: [
      { inlineData: { mimeType, data: imageBase64 } },
      { text: prompt },
    ],
    config: { responseMimeType: "application/json" },
  });

  const clean = res.text.replace(/```json|```/g, "").trim();
  const parsed = plateSchema.safeParse(JSON.parse(clean));
  if (!parsed.success) {
    throw new Error("Could not read plate items cleanly — try a clearer photo.");
  }

  const oil = oilExtraMap[oilLevel] || oilExtraMap.normal;

  const baseTotals = parsed.data.items.reduce(
    (a, it) => ({
      kcal: a.kcal + it.kcal,
      protein: Number((a.protein + it.protein).toFixed(1)),
      fiber: Number((a.fiber + it.fiber).toFixed(1)),
      carbs: Number((a.carbs + it.carbs).toFixed(1)),
      fat: Number((a.fat + it.fat).toFixed(1)),
    }),
    { kcal: 0, protein: 0, fiber: 0, carbs: 0, fat: 0 }
  );

  const total = {
    ...baseTotals,
    kcal: Math.round(baseTotals.kcal + oil.kcal),
    fat: Number((baseTotals.fat + oil.fat).toFixed(1)),
  };

  // Show honest ±20% range instead of fake exactness!
  const range = {
    minKcal: Math.round(total.kcal * 0.8),
    maxKcal: Math.round(total.kcal * 1.2),
  };

  // Exact diff vs the meal you were SUPPOSED to eat
  const diffVsPlan = {
    extraKcal: total.kcal - plannedKcal,     // + means ate extra, - means under
    extraProtein: Number((total.protein - plannedProtein).toFixed(1)),
    extraFiber: Number((total.fiber - plannedFiber).toFixed(1)),
  };

  await logger.info("AI", "Off-plan plate scanned", { provider: `gemini:${model}` });

  return {
    plateSummary: parsed.data.plateSummary,
    items: parsed.data.items,
    oilAdded: oil,
    total,
    range,
    diffVsPlan,
    tip: parsed.data.tip,
  };
}