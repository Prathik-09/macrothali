import axios from "axios";

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

function getUsdaNutrient(nutrients, number) {
  const found = nutrients.find((n) => String(n.nutrientNumber) === String(number));
  return found ? Number(found.value.toFixed(1)) : 0;
}

export async function searchUSDA(query) {
  const { data } = await axios.get("https://api.nal.usda.gov/fdc/v1/foods/search", {
    params: {
      api_key: process.env.USDA_API_KEY || "DEMO_KEY",
      query,
      pageSize: 5,
      dataType: "Foundation,SR Legacy",
    },
    timeout: 6000,
  });

  if (!data?.foods?.length) return [];

  return data.foods
    .map((f) => {
      const nutrients = f.foodNutrients || [];
      const kcal = getUsdaNutrient(nutrients, "208");
      if (!kcal) return null;

      return {
        name: f.description,
        slug: `usda-${f.fdcId}-${slugify(f.description)}`.slice(0, 75),
        category: "protein",
        dietType: /chicken|beef|pork|fish|salmon|tuna|meat|mutton|prawn|shrimp/i.test(f.description)
          ? "non-veg"
          : /egg/i.test(f.description)
          ? "egg"
          : /milk|cheese|yogurt|curd|butter|ghee|whey/i.test(f.description)
          ? "veg"
          : "vegan",
        isJainFriendly: false,
        kitchenTags: ["live-api"],
        nutritionPer100g: {
          kcal: Math.round(kcal),
          protein: getUsdaNutrient(nutrients, "203"),
          fat: getUsdaNutrient(nutrients, "204"),
          carbs: getUsdaNutrient(nutrients, "205"),
          fiber: getUsdaNutrient(nutrients, "291"),
        },
        source: "USDA FDC",
        externalId: String(f.fdcId),
        pricing: { unit: "kg", avgPrice: 0, minPrice: 0, maxPrice: 0, note: "Live macro — add your local ₹/kg" },
        homeUnit: { label: "100g", grams: 100 },
      };
    })
    .filter(Boolean);
}

export async function searchOpenFoodFacts(query) {
  const { data } = await axios.get("https://world.openfoodfacts.org/cgi/search.pl", {
    params: { search_terms: query, search_simple: 1, action: "process", json: 1, page_size: 5 },
    headers: { "User-Agent": "MacroThali/1.0 (learning MERN project)" },
    timeout: 6000,
  });

  if (!data?.products?.length) return [];

  return data.products
    .map((p) => {
      const n = p.nutriments || {};
      const kcal = n["energy-kcal_100g"];
      const name = (p.product_name || "").trim();
      if (!name || !kcal) return null;

      return {
        name: p.brands ? `${name} (${p.brands.split(",")[0]})` : name,
        slug: `off-${p.code || slugify(name)}`.slice(0, 75),
        category: "grain",
        dietType: "veg",
        isJainFriendly: false,
        kitchenTags: ["live-api", "packaged"],
        nutritionPer100g: {
          kcal: Math.round(Number(kcal)),
          protein: Number((n.proteins_100g || 0).toFixed(1)),
          carbs: Number((n.carbohydrates_100g || 0).toFixed(1)),
          fat: Number((n.fat_100g || 0).toFixed(1)),
          fiber: Number((n.fiber_100g || 0).toFixed(1)),
        },
        source: "Open Food Facts",
        externalId: String(p.code || ""),
        pricing: { unit: "kg", avgPrice: 0, minPrice: 0, maxPrice: 0, note: "Live packaged macro — add local ₹ price" },
        homeUnit: { label: "100g", grams: 100 },
      };
    })
    .filter(Boolean);
}