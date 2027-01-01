# 🥗 MacroThali

> **Real home food. Exact gym macros. Honest Indian ₹ prices.**

MacroThali is a full-stack **MERN + AI** fitness nutrition web app designed for Indian gym-goers who eat real home-cooked meals (dal, khichdi, roti, rice, sabzi, soya, paneer, eggs, chicken, fish & prawns) — without needing a login just to plan their diet.

- **Live App (Frontend):** `https://YOUR-APP.vercel.app`
- **Live API (Backend):** `https://macrothali.onrender.com/api/health`

---

## ✨ Key Features

- **No-Login Meal Planning:** Enter height, weight, age, gender, workout days & goal → get dynamic **calories, protein, carbs, fat, fiber & water** targets with **safe-pace warnings** against crash diets.
- **Dynamic Weight-Based Portion Scaling:** Every meal's gram portions automatically scale for your body stats (e.g., 59 kg female vs. 95 kg male) across **Vegan, Veg, Veg + Eggs, and Non-Veg** plans.
- **Interactive Customization:** Remove, swap, add foods, or adjust grams (`±10g`) inside any meal — calories, protein, fiber, and the **7-day Shopping List** recalculate live.
- **Realistic Indian Retail Pricing:** Seeded **IFCT 2017** staples with transparent low–high `₹/kg` ranges and visible formulas (`grams ÷ 1000 × ₹/kg`).
- **Live Hybrid Nutrition Database (Cache-Aside):** Searches **MongoDB first** (`~15ms`), falls back to **USDA FoodData Central** & **Open Food Facts**, and auto-caches live results in MongoDB.
- **One-Tap Exports:** Download **All 7 Days** or a **single day** as **PNG**, **JPEG**, or multi-page printable **PDF**.
- **Mobile-First UI:** Responsive hamburger drawer, native-style bottom tab bar, thumb-friendly shopping cards, and floating Guide Bot.
- **Hybrid Authentication:** Planning stays 100% open; optional **JWT + `bcryptjs`** accounts protect private **Progress tracking** (7-entry avg, waist cm, hydration, creatine streak) and **Saved Plans**.
- **Community Reach-Out Form:** Saves feedback & price corrections directly to MongoDB with a key-protected inbox endpoint.

---

## 🤖 AI Engineering Highlights

- **Multi-Provider LLM Router & Failover:** Routes fast chat requests to **Groq** (`llama-3.1-8b-instant` / `llama-3.3-70b-versatile`) and structured JSON tasks to **Gemini** (`gemini-3.5-flash-lite`) with automatic failover on `503`/`429` spikes.
- **Grounded Meal Swapper (Anti-Hallucination Pattern):** AI selects *only* verified slugs from MongoDB and returns strict **Zod-validated JSON** — deterministic backend code computes every calorie, protein, fiber, and `₹` total.
- **Off-Plan Plate Check (Vision AI):** Compresses phone photos client-side (`<canvas>` → `~60 KB`), enforces a **5 scans/day/IP** limit, adds an oil/tadka selector, and compares **extra kcal/protein/fiber vs. the planned meal**.
- **Day-by-Day Structured Logging:** Dual logging to daily `.log` files + MongoDB (**30-day TTL auto-cleanup**) with plain-English error hints, secret redaction, and a key-protected `/api/logs` endpoint.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19 (Vite), Tailwind CSS v4, Axios, Lucide Icons, `html-to-image`, `jsPDF` |
| **Backend** | Node.js, Express 5, Mongoose 9, Zod, `bcryptjs`, JWT, CORS |
| **Database** | MongoDB Atlas |
| **Nutrition APIs** | IFCT 2017 (seeded), USDA FoodData Central, Open Food Facts |
| **AI Providers** | Google Gemini (`@google/genai`) + Groq REST API |
| **Deployment** | Vercel (client) + Render (server) |

---

## 📁 Project Structure

```text
MacroThali/
├── client/                  # React (Vite) + Tailwind CSS v4 frontend
│   ├── public/images/       # Food photography assets
│   └── src/
│       ├── components/      # Navbar, GuideBot, AuthModal, PlateCheckCard, ReachOutSection
│       └── pages/           # Landing, SetGoal, DietPlan, FoodPrices, ShoppingList, AskAIChef, Progress
└── server/                  # Express + MongoDB + AI backend
    └── src/
        ├── config/          # MongoDB connection
        ├── middleware/      # JWT requireAuth guard
        ├── models/          # Food, User, SavedPlan, ProgressLog, ContactMessage, SystemLog
        ├── routes/          # /auth, /foods, /plans, /ai, /progress, /contact, /logs
        ├── seed/            # IFCT & USDA Indian Veg/Non-Veg seed data
        └── services/        # macroEngine, nutritionApi, llmRouter, aiService, plateCheckService, logger
```

---

## 🚀 Run Locally

### 1. Backend (`server/`)
```bash
cd server
npm install
```
Create `server/.env` (never commit this file):
```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGO_URI=your_mongodb_atlas_uri
JWT_SECRET=your_random_64_char_secret
ADMIN_KEY=your_admin_key
USDA_API_KEY=DEMO_KEY
GEMINI_API_KEY=your_gemini_key
GEMINI_MODEL=gemini-3.5-flash-lite
GROQ_API_KEY=your_groq_key
GROQ_MODEL=llama-3.3-70b-versatile
GROQ_FALLBACK_MODEL=llama-3.1-8b-instant
```
Seed the database and start the API:
```bash
node src/seed/seedFoods.js
npm run dev
```

### 2. Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## 🗺️ Roadmap (v2)
- Partner / affiliate gym essentials (whey, creatine, kitchen weighing scale) with click analytics
- MongoDB Atlas Vector Search for semantic meal recommendations
- Trainer Mode (custom-branded client PDF diet charts)
- Regional language toggle for family kitchens

---

## ⚠️ Disclaimer
MacroThali provides general fitness nutrition estimates for educational and planning purposes — it is not medical advice.
