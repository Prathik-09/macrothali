import axios from "axios";
import { GoogleGenAI } from "@google/genai";
import { logger } from "./logger.js";

async function callGemini({ prompt, systemInstruction, jsonMode, model }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY missing");

  const ai = new GoogleGenAI({ apiKey: key });
  const res = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      ...(systemInstruction ? { systemInstruction } : {}),
      ...(jsonMode ? { responseMimeType: "application/json" } : {}),
    },
  });
  return { text: res.text, provider: `gemini:${model}` };
}

async function callGroq({ prompt, systemInstruction, jsonMode, model }) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY missing");

  const messages = [];
  if (systemInstruction) messages.push({ role: "system", content: systemInstruction });
  messages.push({ role: "user", content: prompt });

  const { data } = await axios.post(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      model,
      messages,
      temperature: jsonMode ? 0.3 : 0.6,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
    },
    {
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      timeout: 10000,
    }
  );

  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("Empty Groq response");
  return { text, provider: `groq:${model}` };
}

export async function generateWithRouter({ task = "fast", prompt, systemInstruction, jsonMode = false }) {
  const geminiMain = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const groqMain = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
  const groqFast = process.env.GROQ_FALLBACK_MODEL || "llama-3.1-8b-instant";

  const chain =
    task === "fast"
      ? [
          { name: `groq:${groqFast}`, run: () => callGroq({ prompt, systemInstruction, jsonMode, model: groqFast }), enabled: !!process.env.GROQ_API_KEY },
          { name: `groq:${groqMain}`, run: () => callGroq({ prompt, systemInstruction, jsonMode, model: groqMain }), enabled: !!process.env.GROQ_API_KEY },
          { name: `gemini:${geminiMain}`, run: () => callGemini({ prompt, systemInstruction, jsonMode, model: geminiMain }), enabled: !!process.env.GEMINI_API_KEY },
        ]
      : [
          { name: `gemini:${geminiMain}`, run: () => callGemini({ prompt, systemInstruction, jsonMode, model: geminiMain }), enabled: !!process.env.GEMINI_API_KEY },
          { name: `groq:${groqMain}`, run: () => callGroq({ prompt, systemInstruction, jsonMode, model: groqMain }), enabled: !!process.env.GROQ_API_KEY },
          { name: `groq:${groqFast}`, run: () => callGroq({ prompt, systemInstruction, jsonMode, model: groqFast }), enabled: !!process.env.GROQ_API_KEY },
        ];

  const active = chain.filter((c) => c.enabled);
  if (active.length === 0) {
    logger.error("AI", `All AI providers failed for task: ${task}`, {
  statusCode: 503,
  hint: "Both Gemini & Groq failed/rate-limited. Check quota or keys in .env.",
});
    throw new Error("No AI keys configured. Add GEMINI_API_KEY and/or GROQ_API_KEY in server/.env");
  }

  for (const step of active) {
    try {
      const result = await step.run();
logger.info("AI", `${task} request answered`, { provider: result.provider });
return result;
    } catch (err) {
      const rawErr = err.response?.data?.error?.message || err.message;
const status = err.response?.status || (String(rawErr).includes("503") ? 503 : String(rawErr).includes("429") ? 429 : null);
logger.warn("AI", `${step.name} failed — trying next provider`, {
  provider: step.name,
  statusCode: status,
  details: rawErr,
});
    }
  }

  throw new Error("All AI providers busy right now. Please retry shortly.");
}