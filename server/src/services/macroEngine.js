import { z } from "zod";

// Strict input validation (Zod catches bad inputs before math runs)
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
  proteinScoopsPerDay: z.number().min(0).max(3).default(1),
  takesCreatine: z.boolean().default(false),
});

// 1. Mifflin-St Jeor BMR -> TDEE -> safe target calories & macros
export function calculateTargets(input) {
  const base = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age;
  const bmr = Math.round(input.gender === "male" ? base + 5 : base - 161);

  let activity = 1.2; // sedentary
  if (input.workoutDays >= 6) activity = 1.5;
  else if (input.workoutDays >= 4) activity = 1.42;
  else if (input.workoutDays >= 2) activity = 1.35;
  if (input.dailySteps8k) activity += 0.08;

  const tdee = Math.round(bmr * activity);
  const diffKg = input.goalWeightKg - input.weightKg; // negative = fat loss
  const monthlyRate = Math.abs(diffKg) / input.months;

  let goalType = "maintenance";
  let targetKcal = tdee;
  let warning = null;
  let recommendedGoalWeightKg = input.goalWeightKg;

  if (diffKg < -0.5) {
    goalType = "fat-loss";
    const safeMonthlyLoss = Math.min(monthlyRate, 4.0); // max ~4 kg/mo safe pace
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

  const proteinG = Math.round(input.weightKg * (goalType === "fat-loss" ? 1.7 : 1.6));
  const fiberG = Math.round((targetKcal / 1000) * 14);
  const fatG = Math.round((targetKcal * 0.25) / 9);
  const carbsG = Math.max(80, Math.round((targetKcal - proteinG * 4 - fatG * 9) / 4));

  const notes = [];
  if (input.takesCreatine) {
    notes.push("Creatine (3–5g/day): 0 kcal & 0g macros. May hold 1–2 kg muscle water initially — track waist + weekly weight avg.");
  }
  if (!input.dailySteps8k && goalType === "fat-loss") {
    notes.push("No cardio? Walking 8k–10k steps/day burns an extra ~250–350 kcal without hurting gym recovery.");
  }

  return {
    bmr,
    tdee,
    goalType,
    targetKcal,
    macros: { proteinG, carbsG, fatG, fiberG },
    waterLiters: Number((input.weightKg * 0.045).toFixed(1)),
    recommendedGoalWeightKg,
    warning,
    notes,
  };
}

// 2. Exact transparent rupee math for any food & gram amount
export function calcItemStats(food, grams) {
  const ratio = grams / 100;
  const n = food.nutritionPer100g;
  const p = food.pricing;

  let factor, formula;
  if (p.unit === "kg" || p.unit === "L") {
    factor = grams / 1000;
    formula = `${grams}g ÷ 1000 × ₹${p.avgPrice}/${p.unit}`;
  } else if (p.unit === "dozen") {
    const gramsPerPiece = food.slug === "whole-eggs" ? 50 : 100; // egg=50g, banana=100g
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

// 3. Build 7-day plan + exact summed weekly grocery list using live MongoDB foods
export function buildWeeklyPlan(input, foodMap) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const scoopGrams = input.proteinScoopsPerDay * 32;
  let paneerUsed = 0;

  const isNonVeg = input.dietType === "non-veg";
  const allowEggs = input.dietType === "egg" || input.dietType === "non-veg";
  const isVegan = input.dietType === "vegan";
  

  const makeMeal = (slot, title, itemsList) => {
    const items = itemsList
      .filter(([slug, g]) => g > 0 && foodMap.has(slug))
      .map(([slug, g]) => calcItemStats(foodMap.get(slug), g));

    return {
      slot,
      title,
      items,
      totals: items.reduce(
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
      ),
    };
  };

  const weeklyPlan = days.map((day, idx) => {
    const isPaneerDay = !isVegan && !isNonVeg && (idx === 2 || idx === 6) && paneerUsed < input.paneerMaxPerWeek;
    if (isPaneerDay) paneerUsed++;
    const isEggDay = allowEggs && idx % 2 === 1; // Tue, Thu, Sat

    // Breakfast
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
            ...(isEggDay ? [["whole-eggs", 100]] : [["moong-sprouts-dry", 40]]),
            ...(scoopGrams > 0 ? [["protein-scoop", scoopGrams]] : []),
          ];

    // Lunch
    const lItems = isNonVeg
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
          ["wheat-atta", 60], // 2 phulkas
          ["soya-chunks-dry", 40],
          ...(!isVegan ? [["curd-toned-pouch", 150]] : []),
        ];

    // Dinner
    const dItems = isPaneerDay
      ? [
          ["paneer-regular", 100],
          ["toor-dal", 40],
          ["wheat-atta", 60],
        ]
      : isNonVeg && idx % 2 === 0
      ? [
          ["chicken-breast-boneless", 150],
          ["wheat-atta", 60],
          ["curd-toned-pouch", 150],
        ]
      : [
          ["soya-chunks-dry", 45],
          [idx % 2 === 0 ? "yellow-moong-dal" : "kala-chana", 45],
          ["raw-rice", 45],
          ...(!isVegan ? [["curd-toned-pouch", 150]] : []),
        ];

    const meals = [
      makeMeal("Breakfast", idx % 2 === 0 ? "Oats & Fruit Bowl" : isEggDay ? "Quick Chilla/Sattu + 2 Eggs" : "Chilla/Sattu & Sprouts", bItems),
      makeMeal("Lunch", isNonVeg ? "Chicken Curry, Dal & Rice" : idx === 2 ? "Rajma-Soya Rice Bowl" : "Mom's Dal, Soya & 2 Phulkas", lItems),
      makeMeal("Dinner", isPaneerDay ? "Paneer (100g) + Dal & 2 Phulkas" : isNonVeg && idx % 2 === 0 ? "Chicken Tikka & 2 Phulkas" : "Soya-Dal/Chana Khichdi & Curd", dItems),
    ];

    const dayTotals = meals.reduce(
      (acc, m) => ({
        kcal: acc.kcal + m.totals.kcal,
        protein: Number((acc.protein + m.totals.protein).toFixed(1)),
        carbs: Number((acc.carbs + m.totals.carbs).toFixed(1)),
        fat: Number((acc.fat + m.totals.fat).toFixed(1)),
        fiber: Number((acc.fiber + (m.totals.fiber || 0)).toFixed(1)),
        avgCost: acc.avgCost + m.totals.avgCost,
        minCost: acc.minCost + m.totals.minCost,
        maxCost: acc.maxCost + m.totals.maxCost,
      }),
      { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, avgCost: 0, minCost: 0, maxCost: 0 }
    );

    return { day, meals, dayTotals };
  });

  // Aggregate exact 7-day shopping list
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
    (acc, it) => ({
      avg: acc.avg + it.avgCost,
      min: acc.min + it.minCost,
      max: acc.max + it.maxCost,
    }),
    { avg: 0, min: 0, max: 0 }
  );

  return { weeklyPlan, shoppingList, weeklyCost };
}