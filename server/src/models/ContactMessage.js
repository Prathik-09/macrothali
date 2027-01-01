import mongoose from "mongoose";

const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    topic: {
      type: String,
      enum: ["Feedback", "Wrong Food Price", "Feature Request", "General"],
      default: "Feedback",
    },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

export default mongoose.model("ContactMessage", contactMessageSchema);