import mongoose from "mongoose";

const progressLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    weightKg: { type: Number, required: true, min: 30, max: 250 },
    waistCm: { type: Number, min: 40, max: 200, default: null },
    waterLiters: { type: Number, min: 0, max: 12, default: 0 },
    steps: { type: Number, min: 0, max: 100000, default: 0 },
    tookCreatine: { type: Boolean, default: false },
    note: { type: String, trim: true, maxlength: 200, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("ProgressLog", progressLogSchema);