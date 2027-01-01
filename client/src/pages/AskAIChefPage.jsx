import { useState } from "react";
import axios from "axios";
import PlateCheckCard from "../components/PlateCheckCard";

export default function AskAIChefPage({ planData }) {
  const [request, setRequest] = useState("No soya tonight — give me something quick with dal & curd");
  const [dietType, setDietType] = useState(planData?.input?.dietType || "veg");
  const [targetKcal, setTargetKcal] = useState(550);
  const [targetProtein, setTargetProtein] = useState(35);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSwap(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const { data } = await axios.post("/api/ai/swap", {
        request,
        dietType,
        targetKcal: Number(targetKcal),
        targetProtein: Number(targetProtein),
      });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.error || "AI request failed. Check AI keys in server/.env");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-black tracking-tight">Ask AI Chef</h1>
        <p className="text-sm text-muted mt-1">
          AI suggests meals using <strong>only real MongoDB foods</strong> — our backend calculates exact calories, protein, fiber &amp; ₹ math.
        </p>
      </div>

      <form onSubmit={handleSwap} className="modern-card rounded-3xl p-5 sm:p-6 space-y-4">
        <textarea
          rows={2}
          value={request}
          onChange={(e) => setRequest(e.target.value)}
          placeholder="e.g., Quick post-workout dinner under 10 mins, no paneer..."
          className="w-full rounded-2xl bg-surface/70 border border-border px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary"
        />

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end">
          <label className="space-y-1">
            <span className="text-muted">Diet</span>
            <select
              value={dietType}
              onChange={(e) => setDietType(e.target.value)}
              className="w-full rounded-xl bg-surface/70 border border-border px-3 py-2"
            >
              <option value="vegan">Vegan</option>
              <option value="veg">Veg</option>
              <option value="egg">Veg + Eggs</option>
              <option value="non-veg">Non-Veg</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-muted">Target kcal</span>
            <input
              type="number"
              value={targetKcal}
              onChange={(e) => setTargetKcal(e.target.value)}
              className="w-full rounded-xl bg-surface/70 border border-border px-3 py-2"
            />
          </label>
          <label className="space-y-1">
            <span className="text-muted">Target Protein (g)</span>
            <input
              type="number"
              value={targetProtein}
              onChange={(e) => setTargetProtein(e.target.value)}
              className="w-full rounded-xl bg-surface/70 border border-border px-3 py-2"
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="py-2.5 rounded-full bg-linear-to-r from-primary to-emerald-500 text-white font-bold shadow-md shadow-emerald-600/20 cursor-pointer hover:opacity-95 disabled:opacity-60"
          >
            {loading ? "Thinking..." : "Ask AI Chef →"}
          </button>
        </div>
      </form>

      {error && (
        <div className="p-3 rounded-xl bg-nonveg-soft text-nonveg text-xs font-semibold">{error}</div>
      )}

      {result && (
        <div className="modern-card rounded-3xl p-5 sm:p-6 space-y-3 animate-fade-up">
          <div className="flex flex-wrap justify-between items-start gap-2">
            <div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary-soft text-primary">
                ✓ Verified by {result.verifiedBy}
              </span>
              <h2 className="text-lg font-extrabold mt-2">{result.title}</h2>
              <p className="text-xs text-muted">{result.reason}</p>
            </div>
            <div className="text-right text-xs">
              <div className="text-lg font-black">{result.totals.kcal} kcal</div>
              <div className="font-bold text-primary">{result.totals.protein}g protein</div>
              <div className="font-semibold text-ink">{result.totals.fiber || 0}g fiber</div>
              <div className="text-muted">
                ~₹{result.totals.avgCost} (₹{result.totals.minCost}–₹{result.totals.maxCost})
              </div>
            </div>
          </div>

          <div className="divide-y divide-border text-xs border-t border-border pt-2">
            {result.items.map((it) => (
              <div key={it.slug} className="py-2 flex flex-wrap justify-between gap-2">
                <span>
                  <strong>{it.name}</strong> ({it.grams}g) — {it.kcal} kcal • {it.protein}g P • {it.fiber || 0}g F
                </span>
                <span className="formula">{it.formula} = ₹{it.avgCost}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <PlateCheckCard plannedMeal={planData?.weeklyPlan?.[0]?.meals?.[1]} />
    </div>
  );
}