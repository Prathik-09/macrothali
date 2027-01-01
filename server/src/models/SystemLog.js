import mongoose from "mongoose";

const systemLogSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, index: true }, // YYYY-MM-DD (day-by-day filter!)
    level: { type: String, enum: ["INFO", "WARN", "ERROR"], required: true, index: true },
    category: {
      type: String,
      enum: ["AI", "FOOD_API", "AUTH", "DB", "API", "SYSTEM"],
      default: "SYSTEM",
      index: true,
    },
    message: { type: String, required: true },      // Clear headline
    hint: { type: String, default: "" },            // Plain-English fix suggestion!
    route: { type: String, default: "" },           // e.g. POST /api/ai/swap
    statusCode: { type: Number, default: null },
    provider: { type: String, default: "" },        // e.g. gemini:gemini-3.5-flash-lite
    details: { type: String, default: "" },         // Truncated raw error (no secrets!)
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 60 * 60 * 24 * 30, // Auto-delete after 30 days (keeps free Atlas tier clean!)
    },
  },
  { versionKey: false }
);

export default mongoose.model("SystemLog", systemLogSchema);