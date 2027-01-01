import mongoose from "mongoose";

const foodSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    category: {
      type: String,
      enum: ["protein", "dal-legume", "grain", "dairy", "veg", "fruit", "fat", "supplement"],
      required: true,
    },
    dietType: {
      type: String,
      enum: ["vegan", "veg", "egg", "non-veg"],
      required: true,
    },
    isJainFriendly: { type: Boolean, default: false },
    kitchenTags: [{ type: String }], // e.g. ["home", "hostel", "self-cook", "quick"]

    // Verified nutrition PER 100g (or 100ml for liquids)
    nutritionPer100g: {
      kcal: { type: Number, required: true },
      protein: { type: Number, required: true },
      carbs: { type: Number, required: true },
      fat: { type: Number, required: true },
      fiber: { type: Number, default: 0 },
    },
    source: {
      type: String,
      enum: ["IFCT 2017", "USDA FDC", "Open Food Facts", "Manual Verified"],
      default: "IFCT 2017",
    },
    externalId: { type: String, default: null }, // FDC ID or barcode when cached from live APIs

    // Realistic Indian retail pricing (transparent low-high range)
    pricing: {
      unit: { type: String, enum: ["kg", "L", "dozen", "bunch", "piece", "scoop"], default: "kg" },
      avgPrice: { type: Number, required: true }, // ₹ per unit
      minPrice: { type: Number, required: true }, // realistic low ₹
      maxPrice: { type: Number, required: true }, // realistic high ₹
      note: { type: String, default: "" },        // e.g. "Pouch ₹80/kg; tub ~₹135/kg"
      priceUpdatedAt: { type: Date, default: Date.now },
    },

    // Everyday kitchen unit for "Grams ↔ Katori" toggle
    homeUnit: {
      label: { type: String, default: "100g" },   // e.g. "1 katori dry"
      grams: { type: Number, default: 100 },      // e.g. 50
    },

    // Frequency cap hints (for budget rules like paneer max 2x/wk)
    defaultWeeklyMaxMeals: { type: Number, default: 14 },

    // Phase 2 AI RAG: vector embedding stored right here for Atlas Vector Search
    embedding: { type: [Number], default: undefined, select: false },
  },
  { timestamps: true }
);

// Fast text search for "Food & Prices" tab
foodSchema.index({ name: "text", category: "text" });

export default mongoose.model("Food", foodSchema);