import mongoose from "mongoose";

const savedPlanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // One latest customized plan per user (upserted cleanly!)
      index: true,
    },
    planData: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

export default mongoose.model("SavedPlan", savedPlanSchema);