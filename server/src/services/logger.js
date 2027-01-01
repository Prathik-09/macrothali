import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import SystemLog from "../models/SystemLog.js";

const LOG_DIR = path.resolve("logs");
if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });

const todayKey = () => new Date().toISOString().slice(0, 10);

// Auto-generate plain-English fix hints for common failures
function detectHint(text = "") {
  const s = String(text).toLowerCase();
  if (s.includes("429") || s.includes("quota") || s.includes("rate limit"))
    return "Hit AI/API rate limit — wait 1 minute, reduce rapid clicks, or rely on Groq/Gemini failover.";
  if (s.includes("503") || s.includes("unavailable") || s.includes("high demand"))
    return "AI provider is temporarily overloaded — retry shortly or check fallback model logs.";
  if (s.includes("404") && s.includes("model"))
    return "Model name retired/invalid — update GEMINI_MODEL or GROQ_MODEL in server/.env.";
  if (s.includes("api_key_invalid") || s.includes("invalid api key") || s.includes("401"))
    return "Check API key / token in server/.env (no quotes or extra spaces) and restart server.";
  if (s.includes("bad auth"))
    return "MongoDB username/password mismatch in MONGO_URI.";
  if (s.includes("timeout") || s.includes("econnrefused"))
    return "External service did not respond in time — check internet or provider status.";
  return "";
}

// Mask accidental secrets before writing anywhere
function sanitize(str = "") {
  return String(str)
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "AIza***REDACTED***")
    .replace(/gsk_[0-9A-Za-z_-]{10,}/g, "gsk_***REDACTED***")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer ***REDACTED***")
    .slice(0, 800);
}

export async function writeLog({
  level = "INFO",
  category = "SYSTEM",
  message,
  hint,
  route = "",
  statusCode = null,
  provider = "",
  details = "",
}) {
  const date = todayKey();
  const time = new Date().toISOString().slice(11, 19);
  const safeDetails = sanitize(details);
  const finalHint = hint || detectHint(`${message} ${safeDetails}`);

  // 1. Readable console output
  const tag = `[${time}] [${level}] [${category}]${provider ? ` [${provider}]` : ""}`;
  const line = `${tag} ${message}${finalHint ? ` | HINT: ${finalHint}` : ""}`;
  if (level === "ERROR") console.error(line);
  else if (level === "WARN") console.warn(line);
  else console.log(line);

  // 2. Append to daily file: server/logs/YYYY-MM-DD.log
  try {
    const filePath = path.join(LOG_DIR, `${date}.log`);
    const fileLine =
      `${line}` +
      (route ? ` | route=${route}` : "") +
      (statusCode ? ` | status=${statusCode}` : "") +
      (safeDetails ? ` | details=${safeDetails.replace(/\n/g, " ")}` : "") +
      "\n";
    fs.appendFileSync(filePath, fileLine, "utf8");
  } catch {
    // never crash app if disk write fails on read-only host
  }

  // 3. Persist to MongoDB (only if connected)
  try {
    if (mongoose.connection.readyState === 1) {
      await SystemLog.create({
        date,
        level,
        category,
        message: sanitize(message),
        hint: finalHint,
        route,
        statusCode,
        provider,
        details: safeDetails,
      });
    }
  } catch {
    // logging must never crash the main request
  }
}

export const logger = {
  info: (category, message, meta = {}) => writeLog({ level: "INFO", category, message, ...meta }),
  warn: (category, message, meta = {}) => writeLog({ level: "WARN", category, message, ...meta }),
  error: (category, message, meta = {}) => writeLog({ level: "ERROR", category, message, ...meta }),
};