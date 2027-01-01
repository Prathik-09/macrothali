import express from "express";
import { z } from "zod";
import ContactMessage from "../models/ContactMessage.js";

const router = express.Router();

const contactSchema = z.object({
  name: z.string().min(2, "Enter your name").max(80),
  email: z.string().email("Enter a valid email").max(120),
  topic: z.enum(["Feedback", "Wrong Food Price", "Feature Request", "General"]).default("Feedback"),
  message: z.string().min(5, "Write a short message").max(1000),
});

// POST /api/contact — save reach-out message to MongoDB
router.post("/", async (req, res) => {
  try {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid input" });
    }
    const saved = await ContactMessage.create(parsed.data);
    res.status(201).json({ ok: true, id: saved._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/contact?key=YOUR_ADMIN_KEY — private inbox view
router.get("/", async (req, res) => {
  try {
    if (!process.env.ADMIN_KEY || req.query.key !== process.env.ADMIN_KEY) {
      return res.status(401).json({ error: "Unauthorized — pass ?key=ADMIN_KEY" });
    }
    const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(100);
    res.json({ count: messages.length, messages });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
export default router;