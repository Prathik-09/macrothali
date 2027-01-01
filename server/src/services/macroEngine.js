import { z } from "zod";

export const planInputSchema = z.object({
  gender: z.enum(["male", "female"]).default("male"),
  age: z.number().min(14).max(90),
  heightCm: z.number().min(120).max(230),
  weightKg: z.number().min(30).max(250),
  goalWeightKg: z.number().min(30).max(250),
  months: z.number().min(1).max(24).default(1),
  workoutDays: z.number().min(0).max(7).default(4),
  dailySteps8k: z.boolean().default(false),
  dietType: z.enum(["vegan", "veg", "egg", "non-veg"]).default("veg"),
  paneerMaxPerWeek: z.number().min(0).max(14).default(2),
  chickenMaxPerWeek: z.number().min(0).max(14).default(7),
  eggsPerDay: z.number().min(0).max(6).default(2),
  proteinScoopsPerDay: z.number().min(0).max(3).default(1),
  takesCreatine: z.boolean().default(false),
});

const round5 = (n) => Math.max(10, Math.round(n / 5) * 5);
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

// Dynamic targets based on height, weight, gender, age, workoutDays & goal
export function calculateTargets(input) {
  const base = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age;
  const bmr = Math.round(input.gender === "male" ? base + 5 : base - 161);

  let activity = 1.2;
  if (input.workoutDays >= 6) activity = 1.5;
  else if (input.workoutDays >= 4) activity = 1.42;
  else if (input.workoutDays >= 2) activity = 1.35;
  if (input.dailySteps8k) activity += 0.08;

  const tdee = Math.round(bmr * activity);
  const diffKg = input.goalWeightKg - input.weightKg;
  const monthlyRate = Math.abs(diffKg) / input.months;

  let goalType = "maintenance";
  let targetKcal = tdee;
  let warning = null;
  let recommendedGoalWeightKg = input.goalWeightKg;

  if (diffKg < -0.5) {
    goalType = "fat-loss";
    const safeMonthlyLoss = Math.min(monthlyRate, 4.0);
    if (monthlyRate > 4.5) {
      recommendedGoalWeightKg = Number((input.weightKg - 4.0 * input.months).toFixed(1));
      warning = `Losing ${Math.abs(diffKg)} kg in ${input.months} mo is too aggressive (risks muscle loss). Safe target: ~${recommendedGoalWeightKg} kg.`;
    }
    const deficit = Math.min(850, Math.round((safeMonthlyLoss * 7700) / 30));
    const minFloor = input.gender === "male" ? 1500 : 1200;
    targetKcal = Math.max(minFloor, tdee - deficit);
  } else if (diffKg > 0.5) {
    goalType = "lean-bulk";
    targetKcal = tdee + Math.min(400, Math.round((monthlyRate * 7700) / 30));
  }

  // Protein scales with body weight & goal (higher during fat loss to preserve muscle)
  const proteinFactor = goalType === "fat-loss" ? 1.7 : goalType === "lean-bulk" ? 1.6 : 1.5;
  const proteinG = Math.round(input.weightKg * proteinFactor);

  // Fat: 25% of target calories
  const fatG = Math.round((targetKcal * 0.25) / 9);

  // Carbs: remaining calories
  const carbsG = Math.max(60, Math.round((targetKcal - proteinG * 4 - fatG * 9) / 4));

  // Fiber: 14g per 1,000 kcal with gender-appropriate adult floor
  const minFiber = input.gender === "male" ? 30 : 25;
  const fiberG = Math.max(minFiber, Math.round((targetKcal / 1000) * 14));

  // Water: weight-based + extra for creatine
  const waterLiters = Number(
    clamp(input.weightKg * 0.045 + (input.takesCreatine ? 0.3 : 0), 2.0, 5.0).toFixed(1)
  );

  const notes = [];
  if (input.takesCreatine) {
    notes.push("Creatine (3–5g/day): 0 kcal & 0g macros. May hold 1–2 kg muscle water initially — track waist + weekly weight avg.");
  }
  if (!input.dailySteps8k && goalType === "fat-loss") {
    notes.push("No cardio? Walking 8k–10k steps/day burns an extra ~250–350 kcal without hurting gym recovery.");
  }
  if (input.dietType === "non-veg") {
    notes.push("Non-veg variety: swap chicken anytime with equal-protein Rohu/Basa fish, Prawns, or Egg Whites using the Swap button.");
  }

  return {
    bmr,
    tdee,
    goalType,
    targetKcal,
    macros: { proteinG, carbsG, fatG, fiberG },
    waterLiters,
    recommendedGoalWeightKg,
    warning,
    notes,
  };
}

export function calcItemStats(food, grams) {
  const ratio = grams / 100;
  const n = food.nutritionPer100g;
  const p = food.pricing;

  let factor, formula;
  if (p.unit === "kg" || p.unit === "L") {
    factor = grams / 1000;
    formula = `${grams}g ÷ 1000 × ₹${p.avgPrice}/${p.unit}`;
  } else if (p.unit === "dozen") {
    const gramsPerPiece = food.slug === "whole-eggs" ? 50 : 100;
    const pcs = grams / gramsPerPiece;
    factor = pcs / 12;
    formula = `${pcs.toFixed(1).replace(/\.0$/, "")} pcs ÷ 12 × ₹${p.avgPrice}/doz`;
  } else if (p.unit === "scoop") {
    const scoops = grams / 32;
    factor = scoops;
    formula = `${scoops.toFixed(1).replace(/\.0$/, "")} scoop × ₹${p.avgPrice}`;
  } else {
    factor = grams / 100;
    formula = `${grams}g × ₹${p.avgPrice}`;
  }

  return {
    slug: food.slug,
    name: food.name,
    dietType: food.dietType,
    grams,
    kcal: Math.round(n.kcal * ratio),
    protein: Number((n.protein * ratio).toFixed(1)),
    carbs: Number((n.carbs * ratio).toFixed(1)),
    fat: Number((n.fat * ratio).toFixed(1)),
    fiber: Number(((n.fiber || 0) * ratio).toFixed(1)),
    avgCost: Math.round(p.avgPrice * factor),
    minCost: Math.round(p.minPrice * factor),
    maxCost: Math.round(p.maxPrice * factor),
    formula,
    unit: p.unit,
    avgPrice: p.avgPrice,
    minPrice: p.minPrice,
    maxPrice: p.maxPrice,
    priceNote: p.note,
  };
}

const PROTEIN_SLUGS = new Set([
  "chicken-breast-boneless",
  "fish-rohu",
  "fish-basa",
  "prawns-raw",
  "egg-whites",
  "soya-chunks-dry",
  "paneer-regular",
  "yellow-moong-dal",
  "toor-dal",
  "rajma-dry",
  "kala-chana",
  "moong-sprouts-dry",
]);

const FIXED_SLUGS = new Set(["protein-scoop", "whole-eggs", "banana-robusta"]);

export function buildWeeklyPlan(input, foodMap) {
  const targets = calculateTargets(input);
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const scoopGrams = input.proteinScoopsPerDay * 32;
  const eggGrams = (input.eggsPerDay ?? 2) * 50;

  let paneerUsed = 0;
  let chickenUsed = 0;

  const isNonVeg = input.dietType === "non-veg";
  const allowEggs = input.dietType === "egg" || input.dietType === "non-veg";
  const isVegan = input.dietType === "vegan";
  const hasFish = foodMap.has("fish-rohu");

  const sumTotals = (list) =>
    list.reduce(
      (acc, it) => ({
        kcal: acc.kcal + it.kcal,
        protein: Number((acc.protein + it.protein).toFixed(1)),
        carbs: Number((acc.carbs + it.carbs).toFixed(1)),
        fat: Number((acc.fat + it.fat).toFixed(1)),
        fiber: Number((acc.fiber + (it.fiber || 0)).toFixed(1)),
        avgCost: acc.avgCost + it.avgCost,
        minCost: acc.minCost + it.minCost,
        maxCost: acc.maxCost + it.maxCost,
      }),
      { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, avgCost: 0, minCost: 0, maxCost: 0 }
    );

  // Dynamically scales scalable protein & carb portions to hit THIS user's targets!
  function scaleDayMeals(rawMeals) {
    let baseProt = 0,
      fixedProt = 0,
      baseKcal = 0,
      fixedKcal = 0;

    for (const m of rawMeals) {
      for (const [slug, g] of m.items) {
        const f = foodMap.get(slug);
        if (!f || g <= 0) continue;
        const p = (f.nutritionPer100g.protein * g) / 100;
        const k = (f.nutritionPer100g.kcal * g) / 100;
        baseProt += p;
        baseKcal += k;
        if (FIXED_SLUGS.has(slug)) {
          fixedProt += p;
          fixedKcal += k;
        }
      }
    }

    const scalableProt = Math.max(1, baseProt - fixedProt);
    const desiredScalableProt = Math.max(15, targets.macros.proteinG - fixedProt);
    const protScale = clamp(desiredScalableProt / scalableProt, 0.45, 1.8);

    const scalableKcal = Math.max(1, baseKcal - fixedKcal);
    const desiredScalableKcal = Math.max(400, targets.targetKcal - fixedKcal);
    const kcalScale = clamp(desiredScalableKcal / scalableKcal, 0.5, 1.7);

    return rawMeals.map((m) => {
      const items = m.items
        .filter(([slug, g]) => g > 0 && foodMap.has(slug))
        .map(([slug, g]) => {
          const finalG = FIXED_SLUGS.has(slug)
            ? g
            : round5(g * (PROTEIN_SLUGS.has(slug) ? protScale : kcalScale));
          return calcItemStats(foodMap.get(slug), finalG);
        });
      return { slot: m.slot, title: m.title, items, totals: sumTotals(items) };
    });
  }

  const weeklyPlan = days.map((day, idx) => {
    const isPaneerDay =
      !isVegan && !isNonVeg && (idx === 2 || idx === 6) && paneerUsed < input.paneerMaxPerWeek;
    if (isPaneerDay) paneerUsed++;

    const isEggDay = allowEggs && eggGrams > 0 && (isNonVeg || idx % 2 === 1);
    const useFishLunch = isNonVeg && idx === 4 && hasFish; // Friday fish variety!
    const useChickenLunch = isNonVeg && !useFishLunch && chickenUsed < input.chickenMaxPerWeek;
    if (useChickenLunch) chickenUsed++;

    const useChickenDinner = isNonVeg && idx % 2 === 0 && chickenUsed < input.chickenMaxPerWeek;
    if (useChickenDinner) chickenUsed++;

    const bItems =
      idx % 2 === 0
        ? [
            ["rolled-oats", 50],
            ["banana-robusta", 100],
            ...(!isVegan ? [["toned-milk", 200]] : []),
            ...(scoopGrams > 0 ? [["protein-scoop", scoopGrams]] : []),
          ]
        : [
            [idx === 1 ? "besan" : "chana-sattu", idx === 1 ? 65 : 35],
            ["banana-robusta", 100],
            ...(isEggDay ? [["whole-eggs", eggGrams]] : [["moong-sprouts-dry", 40]]),
            ...(scoopGrams > 0 ? [["protein-scoop", scoopGrams]] : []),
          ];

    const lItems = useFishLunch
      ? [
          ["fish-rohu", 180],
          ["raw-rice", 55],
          ["toor-dal", 40],
        ]
      : useChickenLunch
      ? [
          ["chicken-breast-boneless", 150],
          ["raw-rice", 55],
          ["toor-dal", 40],
        ]
      : idx === 2
      ? [
          ["rajma-dry", 55],
          ["soya-chunks-dry", 35],
          ["raw-rice", 55],
          ...(!isVegan ? [["curd-toned-pouch", 150]] : []),
        ]
      : [
          ["yellow-moong-dal", 55],
          ["wheat-atta", 60],
          ["soya-chunks-dry", 40],
          ...(!isVegan ? [["curd-toned-pouch", 150]] : []),
        ];

    const dItems = isPaneerDay
      ? [
          ["paneer-regular", 100],
          ["toor-dal", 40],
          ["wheat-atta", 60],
        ]
      : useChickenDinner
      ? [
          ["chicken-breast-boneless", 140],
          ["wheat-atta", 60],
          ["curd-toned-pouch", 150],
        ]
      : [
          ["soya-chunks-dry", 45],
          [idx % 2 === 0 ? "yellow-moong-dal" : "kala-chana", 45],
          ["raw-rice", 45],
          ...(!isVegan ? [["curd-toned-pouch", 150]] : []),
        ];

    const rawMeals = [
      {
        slot: "Breakfast",
        title:
          idx % 2 === 0
            ? "Oats & Fruit Bowl"
            : isEggDay
            ? `Chilla/Sattu + ${input.eggsPerDay ?? 2} Eggs`
            : "Chilla/Sattu & Sprouts",
        items: bItems,
      },
      {
        slot: "Lunch",
        title: useFishLunch
          ? "Fish Curry, Dal & Rice"
          : useChickenLunch
          ? "Chicken Curry, Dal & Rice"
          : idx === 2
          ? "Rajma-Soya Rice Bowl"
          : "Mom's Dal, Soya & 2 Phulkas",
        items: lItems,
      },
      {
        slot: "Dinner",
        title: isPaneerDay
          ? "Paneer + Dal & Phulkas"
          : useChickenDinner
          ? "Chicken Tikka & Phulkas"
          : "Soya-Dal/Chana Khichdi & Curd",
        items: dItems,
      },
    ];

    const meals = scaleDayMeals(rawMeals);
    return { day, meals, dayTotals: sumTotals(meals.map((m) => m.totals)) };
  });

  const groceryMap = new Map();
  for (const d of weeklyPlan) {
    for (const m of d.meals) {
      for (const it of m.items) {
        if (!groceryMap.has(it.slug)) {
          groceryMap.set(it.slug, { slug: it.slug, name: it.name, grams: 0 });
        }
        groceryMap.get(it.slug).grams += it.grams;
      }
    }
  }

  const shoppingList = Array.from(groceryMap.values()).map((entry) =>
    calcItemStats(foodMap.get(entry.slug), entry.grams)
  );

  const weeklyCost = shoppingList.reduce(
    (acc, it) => ({ avg: acc.avg + it.avgCost, min: acc.min + it.minCost, max: acc.max + it.maxCost }),
    { avg: 0, min: 0, max: 0 }
  );

  return { weeklyPlan, shoppingList, weeklyCost };
}