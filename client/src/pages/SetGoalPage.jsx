import { useState } from "react";
import axios from "axios";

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
    proteinScoopsPerDay: 1,
    takesCreatine: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await axios.post("/api/plans/generate", form);
      onPlanGenerated(data);
    } catch (err) {
      setError(err.response?.data?.error || "Could not reach backend. Is server running on port 5000?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">Set My Goal</h1>
        <p className="text-sm text-muted mt-1">Fill out these 3 short boxes and hit Generate — pulled live from MongoDB.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-2xl p-5 space-y-3 text-xs">
          <h2 className="text-sm font-bold">1. About You</h2>
          <label className="block space-y-1">
            <span className="text-muted">Gender</span>
            <select value={form.gender} onChange={(e) => update("gender", e.target.value)} className="w-full rounded-xl bg-bg border border-border px-3 py-2">
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-muted">Age</span>
              <input type="number" value={form.age} onChange={(e) => update("age", Number(e.target.value))} className="w-full rounded-xl bg-bg border border-border px-3 py-2" />
            </label>
            <label className="block space-y-1">
              <span className="text-muted">Height (cm)</span>
              <input type="number" value={form.heightCm} onChange={(e) => update("heightCm", Number(e.target.value))} className="w-full rounded-xl bg-bg border border-border px-3 py-2" />
            </label>
            <label className="block space-y-1">
              <span className="text-muted">Weight (kg)</span>
              <input type="number" value={form.weightKg} onChange={(e) => update("weightKg", Number(e.target.value))} className="w-full rounded-xl bg-bg border border-border px-3 py-2" />
            </label>
            <label className="block space-y-1">
              <span className="text-muted">Goal (kg)</span>
              <input type="number" value={form.goalWeightKg} onChange={(e) => update("goalWeightKg", Number(e.target.value))} className="w-full rounded-xl bg-bg border border-border px-3 py-2" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-muted">Months</span>
              <input type="number" min="1" max="24" value={form.months} onChange={(e) => update("months", Number(e.target.value))} className="w-full rounded-xl bg-bg border border-border px-3 py-2" />
            </label>
            <label className="block space-y-1">
              <span className="text-muted">Gym Days/Wk</span>
              <input type="number" min="0" max="7" value={form.workoutDays} onChange={(e) => update("workoutDays", Number(e.target.value))} className="w-full rounded-xl bg-bg border border-border px-3 py-2" />
            </label>
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-5 space-y-2.5 text-xs">
          <h2 className="text-sm font-bold">2. Diet Preference</h2>
          {[
            ["veg", "Vegetarian (dal, roti, soya, limited paneer)"],
            ["egg", "Veg + Optional Eggs (alt days, max 2)"],
            ["non-veg", "Non-Veg (chicken, eggs + home food)"],
            ["vegan", "Vegan (no dairy or eggs)"],
          ].map(([val, label]) => (
            <label
              key={val}
              className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer ${
                form.dietType === val ? "bg-primary-soft border-primary font-semibold" : "bg-bg border-border"
              }`}
            >
              <input type="radio" name="dietType" checked={form.dietType === val} onChange={() => update("dietType", val)} />
              <span>{label}</span>
            </label>
          ))}
        </div>

        <div className="bg-card border border-border rounded-2xl p-5 flex flex-col justify-between gap-4 text-xs">
          <div className="space-y-3">
            <h2 className="text-sm font-bold">3. Caps &amp; Supplements</h2>
            <label className="flex justify-between items-center gap-2">
              <span>Paneer max meals/week</span>
              <input type="number" min="0" max="14" value={form.paneerMaxPerWeek} onChange={(e) => update("paneerMaxPerWeek", Number(e.target.value))} className="w-16 rounded-lg bg-bg border border-border px-2 py-1 text-right" />
            </label>
            <label className="flex justify-between items-center gap-2">
              <span>Protein scoops / day</span>
              <input type="number" min="0" max="3" value={form.proteinScoopsPerDay} onChange={(e) => update("proteinScoopsPerDay", Number(e.target.value))} className="w-16 rounded-lg bg-bg border border-border px-2 py-1 text-right" />
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.takesCreatine} onChange={(e) => update("takesCreatine", e.target.checked)} />
              <span>I take Creatine (3–5g/day, 0 kcal)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.dailySteps8k} onChange={(e) => update("dailySteps8k", e.target.checked)} />
              <span>I walk 8k–10k steps/day</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full text-xs font-bold bg-primary text-[#fbf8f3] cursor-pointer hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Generating from MongoDB..." : "Generate My 7-Day Plan →"}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-nonveg-soft text-nonveg text-xs font-semibold">
          {error}
        </div>
      )}
    </form>
  );
}