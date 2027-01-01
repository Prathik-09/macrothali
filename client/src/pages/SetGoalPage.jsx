import { useMemo, useState } from "react";
import axios from "axios";

function previewTargets(form) {
  const base = 10 * form.weightKg + 6.25 * form.heightCm - 5 * form.age;
  const bmr = Math.round(form.gender === "male" ? base + 5 : base - 161);
  let activity = 1.2;
  if (form.workoutDays >= 6) activity = 1.5;
  else if (form.workoutDays >= 4) activity = 1.42;
  else if (form.workoutDays >= 2) activity = 1.35;
  if (form.dailySteps8k) activity += 0.08;

  const tdee = Math.round(bmr * activity);
  const diffKg = form.goalWeightKg - form.weightKg;
  const monthlyRate = Math.abs(diffKg) / Math.max(1, form.months);

  let goalType = "maintenance";
  let targetKcal = tdee;
  if (diffKg < -0.5) {
    goalType = "fat-loss";
    const safeLoss = Math.min(monthlyRate, 4.0);
    const deficit = Math.min(850, Math.round((safeLoss * 7700) / 30));
    targetKcal = Math.max(form.gender === "male" ? 1500 : 1200, tdee - deficit);
  } else if (diffKg > 0.5) {
    goalType = "lean-bulk";
    targetKcal = tdee + Math.min(400, Math.round((monthlyRate * 7700) / 30));
  }

  const pFactor = goalType === "fat-loss" ? 1.7 : goalType === "lean-bulk" ? 1.6 : 1.5;
  const proteinG = Math.round(form.weightKg * pFactor);
  const fiberG = Math.max(form.gender === "male" ? 30 : 25, Math.round((targetKcal / 1000) * 14));
  const waterL = Math.min(5, Math.max(2, form.weightKg * 0.045 + (form.takesCreatine ? 0.3 : 0))).toFixed(1);

  return { targetKcal, proteinG, fiberG, waterL };
}

export default function SetGoalPage({ onPlanGenerated }) {
  const [form, setForm] = useState({
    gender: "male",
    age: 22,
    heightCm: 175,
    weightKg: 79,
    goalWeightKg: 75,
    months: 1,
    workoutDays: 6,
    dailySteps8k: false,
    dietType: "veg",
    paneerMaxPerWeek: 2,
    chickenMaxPerWeek: 7,
    eggsPerDay: 2,
    proteinScoopsPerDay: 1,
    takesCreatine: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const live = useMemo(() => previewTargets(form), [form]);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await axios.post("/api/plans/generate", form);
      onPlanGenerated(data);
    } catch (err) {
      setError(err.response?.data?.error || "Could not reach backend. Is server running?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Set My Goal</h1>
          <p className="text-sm text-muted mt-0.5">
            Calories, protein, fiber, water &amp; every meal's grams scale dynamically from your stats.
          </p>
        </div>
        {/* Live Dynamic Preview Strip */}
        <div className="px-4 py-2 rounded-2xl bg-white border border-border shadow-sm text-xs flex flex-wrap gap-3">
          <span><strong>{live.targetKcal}</strong> kcal</span>
          <span className="text-primary font-bold">{live.proteinG}g P</span>
          <span className="font-semibold">{live.fiberG}g Fiber</span>
          <span className="text-muted">{live.waterL}L Water</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="modern-card rounded-3xl p-5 space-y-3 text-xs">
          <h2 className="text-sm font-extrabold">1. About You</h2>
          <label className="block space-y-1">
            <span className="text-muted">Gender</span>
            <select
              value={form.gender}
              onChange={(e) => update("gender", e.target.value)}
              className="w-full rounded-xl bg-surface/70 border border-border px-3 py-2"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-muted">Age</span>
              <input type="number" value={form.age} onChange={(e) => update("age", Number(e.target.value))} className="w-full rounded-xl bg-surface/70 border border-border px-3 py-2" />
            </label>
            <label className="block space-y-1">
              <span className="text-muted">Height (cm)</span>
              <input type="number" value={form.heightCm} onChange={(e) => update("heightCm", Number(e.target.value))} className="w-full rounded-xl bg-surface/70 border border-border px-3 py-2" />
            </label>
            <label className="block space-y-1">
              <span className="text-muted">Weight (kg)</span>
              <input type="number" value={form.weightKg} onChange={(e) => update("weightKg", Number(e.target.value))} className="w-full rounded-xl bg-surface/70 border border-border px-3 py-2" />
            </label>
            <label className="block space-y-1">
              <span className="text-muted">Goal (kg)</span>
              <input type="number" value={form.goalWeightKg} onChange={(e) => update("goalWeightKg", Number(e.target.value))} className="w-full rounded-xl bg-surface/70 border border-border px-3 py-2" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-muted">Months</span>
              <input type="number" min="1" max="24" value={form.months} onChange={(e) => update("months", Number(e.target.value))} className="w-full rounded-xl bg-surface/70 border border-border px-3 py-2" />
            </label>
            <label className="block space-y-1">
              <span className="text-muted">Gym Days/Wk</span>
              <input type="number" min="0" max="7" value={form.workoutDays} onChange={(e) => update("workoutDays", Number(e.target.value))} className="w-full rounded-xl bg-surface/70 border border-border px-3 py-2" />
            </label>
          </div>
        </div>

        <div className="modern-card rounded-3xl p-5 space-y-2.5 text-xs">
          <h2 className="text-sm font-extrabold">2. Diet Preference</h2>
          {[
            ["veg", "Vegetarian (dal, roti, soya, limited paneer)"],
            ["egg", "Veg + Optional Eggs (alt days)"],
            ["non-veg", "Non-Veg (chicken, fish, prawns, eggs + home food)"],
            ["vegan", "Vegan (no dairy or eggs)"],
          ].map(([val, label]) => (
            <label
              key={val}
              className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition ${
                form.dietType === val ? "bg-primary-soft border-primary font-semibold" : "bg-surface/60 border-border"
              }`}
            >
              <input type="radio" name="dietType" checked={form.dietType === val} onChange={() => update("dietType", val)} className="accent-primary" />
              <span>{label}</span>
            </label>
          ))}
          {form.dietType === "non-veg" && (
            <p className="text-[11px] text-muted pt-1">
              Tip: Includes chicken + Friday fish! Use the <strong>Swap</strong> button anytime to pick <strong>Rohu Fish, Basa Fillet, Prawns, or Egg Whites</strong>.
            </p>
          )}
        </div>

        <div className="modern-card rounded-3xl p-5 flex flex-col justify-between gap-4 text-xs">
          <div className="space-y-3">
            <h2 className="text-sm font-extrabold">3. Caps &amp; Supplements</h2>

            {form.dietType === "non-veg" && (
              <label className="flex justify-between items-center gap-2">
                <span>Chicken max meals/week</span>
                <input
                  type="number"
                  min="0"
                  max="14"
                  value={form.chickenMaxPerWeek}
                  onChange={(e) => update("chickenMaxPerWeek", Number(e.target.value))}
                  className="w-16 rounded-lg bg-surface/70 border border-border px-2 py-1 text-right"
                />
              </label>
            )}

            {(form.dietType === "egg" || form.dietType === "non-veg") && (
              <label className="flex justify-between items-center gap-2">
                <span>Eggs per egg-day</span>
                <input
                  type="number"
                  min="0"
                  max="6"
                  value={form.eggsPerDay}
                  onChange={(e) => update("eggsPerDay", Number(e.target.value))}
                  className="w-16 rounded-lg bg-surface/70 border border-border px-2 py-1 text-right"
                />
              </label>
            )}

            {(form.dietType === "veg" || form.dietType === "egg") && (
              <label className="flex justify-between items-center gap-2">
                <span>Paneer max meals/week</span>
                <input
                  type="number"
                  min="0"
                  max="14"
                  value={form.paneerMaxPerWeek}
                  onChange={(e) => update("paneerMaxPerWeek", Number(e.target.value))}
                  className="w-16 rounded-lg bg-surface/70 border border-border px-2 py-1 text-right"
                />
              </label>
            )}

            <label className="flex justify-between items-center gap-2">
              <span>Protein scoops / day</span>
              <input
                type="number"
                min="0"
                max="3"
                value={form.proteinScoopsPerDay}
                onChange={(e) => update("proteinScoopsPerDay", Number(e.target.value))}
                className="w-16 rounded-lg bg-surface/70 border border-border px-2 py-1 text-right"
              />
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.takesCreatine} onChange={(e) => update("takesCreatine", e.target.checked)} className="accent-primary" />
              <span>I take Creatine (3–5g/day, 0 kcal)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.dailySteps8k} onChange={(e) => update("dailySteps8k", e.target.checked)} className="accent-primary" />
              <span>I walk 8k–10k steps/day</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full text-xs font-bold bg-linear-to-r from-primary to-emerald-500 text-white shadow-md shadow-emerald-600/20 cursor-pointer hover:opacity-95 disabled:opacity-60"
          >
            {loading ? "Generating from MongoDB..." : "Generate My 7-Day Plan →"}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-nonveg-soft text-nonveg text-xs font-semibold">{error}</div>
      )}
    </form>
  );
}