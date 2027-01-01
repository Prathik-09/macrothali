import { useEffect, useState } from "react";
import axios from "axios";
import { Lock, ShieldCheck } from "lucide-react";

const todayStr = () => new Date().toISOString().slice(0, 10);

export default function ProgressPage({ user, onOpenAuth }) {
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState(null);
  const [form, setForm] = useState({
    date: todayStr(),
    weightKg: 79,
    waistCm: "",
    waterLiters: 3.5,
    steps: 8500,
    tookCreatine: true,
    note: "",
  });
  const [saving, setSaving] = useState(false);

  async function load() {
    if (!user) return;
    try {
      const { data } = await axios.get("/api/progress");
      setLogs(data.logs || []);
      setSummary(data.summary || null);
    } catch {
      setLogs([]);
      setSummary(null);
    }
  }

  useEffect(() => {
    load();
  }, [user]);

  if (!user) {
    return (
      <div className="modern-card rounded-3xl p-8 sm:p-12 text-center max-w-xl mx-auto space-y-4 animate-fade-up">
        <div className="w-12 h-12 rounded-2xl bg-primary-soft text-primary grid place-items-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-black tracking-tight">Your progress stays private</h1>
        <p className="text-sm text-muted leading-relaxed">
          Sign in to log your weight, waist cm, hydration, and creatine streak securely in your own
          account — synced across phone and laptop.
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          <button
            onClick={onOpenAuth}
            className="px-6 py-3 rounded-full bg-gradient-to-r from-primary to-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 cursor-pointer hover:scale-[1.02] transition"
          >
            Sign In / Create Free Account
          </button>
        </div>
        <p className="text-[11px] text-muted flex items-center justify-center gap-1.5 pt-2">
          <ShieldCheck className="w-3.5 h-3.5 text-primary" />
          No login required for meal planning, food prices, or shopping lists.
        </p>
      </div>
    );
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.post("/api/progress", {
        date: form.date,
        weightKg: Number(form.weightKg),
        waistCm: form.waistCm ? Number(form.waistCm) : null,
        waterLiters: Number(form.waterLiters),
        steps: Number(form.steps),
        tookCreatine: form.tookCreatine,
        note: form.note,
      });
      setForm((f) => ({ ...f, note: "" }));
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    await axios.delete(`/api/progress/${id}`);
    await load();
  }

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-black tracking-tight">My Progress</h1>
          <p className="text-sm text-muted mt-0.5">
            Private tracker for <strong>{user.name}</strong> — 7-entry average ignores daily water swings.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary-soft text-primary">
          <ShieldCheck className="w-3.5 h-3.5" /> Synced privately
        </span>
      </div>

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="modern-card rounded-2xl p-4">
            <div className="text-xs text-muted">Latest Weight</div>
            <div className="text-xl font-black">{summary.latestWeight ? `${summary.latestWeight} kg` : "—"}</div>
          </div>
          <div className="modern-card rounded-2xl p-4">
            <div className="text-xs text-muted">7-Entry Avg</div>
            <div className="text-xl font-black text-primary">{summary.avgWeight7 ? `${summary.avgWeight7} kg` : "—"}</div>
          </div>
          <div className="modern-card rounded-2xl p-4">
            <div className="text-xs text-muted">Total Change</div>
            <div className="text-xl font-black">
              {summary.totalChangeKg > 0 ? "+" : ""}{summary.totalChangeKg} kg
            </div>
          </div>
          <div className="modern-card rounded-2xl p-4">
            <div className="text-xs text-muted">Creatine Streak</div>
            <div className="text-xl font-black text-egg">{summary.creatineStreak} days</div>
          </div>
        </div>
      )}

      <form onSubmit={handleSave} className="modern-card rounded-2xl p-5 grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs items-end">
        <label className="space-y-1">
          <span className="text-muted">Date</span>
          <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full rounded-xl bg-surface/70 border border-border px-2.5 py-2" />
        </label>
        <label className="space-y-1">
          <span className="text-muted">Weight (kg)</span>
          <input type="number" step="0.1" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} className="w-full rounded-xl bg-surface/70 border border-border px-2.5 py-2" />
        </label>
        <label className="space-y-1">
          <span className="text-muted">Waist (cm)</span>
          <input type="number" step="0.5" placeholder="optional" value={form.waistCm} onChange={(e) => setForm({ ...form, waistCm: e.target.value })} className="w-full rounded-xl bg-surface/70 border border-border px-2.5 py-2" />
        </label>
        <label className="space-y-1">
          <span className="text-muted">Water (L)</span>
          <input type="number" step="0.5" value={form.waterLiters} onChange={(e) => setForm({ ...form, waterLiters: e.target.value })} className="w-full rounded-xl bg-surface/70 border border-border px-2.5 py-2" />
        </label>
        <label className="space-y-1">
          <span className="text-muted">Steps</span>
          <input type="number" value={form.steps} onChange={(e) => setForm({ ...form, steps: e.target.value })} className="w-full rounded-xl bg-surface/70 border border-border px-2.5 py-2" />
        </label>
        <button type="submit" disabled={saving} className="py-2.5 rounded-full bg-primary text-white font-bold cursor-pointer hover:opacity-90">
          {saving ? "Saving..." : "+ Log Day"}
        </button>
        <label className="col-span-2 flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={form.tookCreatine} onChange={(e) => setForm({ ...form, tookCreatine: e.target.checked })} className="accent-primary" />
          <span>Took Creatine (3–5g)</span>
        </label>
        <input
          type="text"
          placeholder="Optional note (e.g. felt strong, slept 8 hrs)"
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
          className="col-span-2 sm:col-span-4 rounded-xl bg-surface/70 border border-border px-3 py-2"
        />
      </form>

      <div className="modern-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-surface border-b border-border">
                <th className="px-4 py-3 font-bold">Date</th>
                <th className="px-4 py-3 font-bold">Weight</th>
                <th className="px-4 py-3 font-bold">Waist</th>
                <th className="px-4 py-3 font-bold">Water / Steps</th>
                <th className="px-4 py-3 font-bold">Creatine</th>
                <th className="px-4 py-3 font-bold">Note</th>
                <th className="px-4 py-3 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-6 text-center text-muted">No entries yet — log your first check-in above!</td></tr>
              ) : (
                logs.map((l) => (
                  <tr key={l._id}>
                    <td className="px-4 py-3 font-semibold">{l.date}</td>
                    <td className="px-4 py-3 font-bold">{l.weightKg} kg</td>
                    <td className="px-4 py-3 text-muted">{l.waistCm ? `${l.waistCm} cm` : "—"}</td>
                    <td className="px-4 py-3 text-muted">{l.waterLiters}L • {l.steps} steps</td>
                    <td className="px-4 py-3">{l.tookCreatine ? "✅" : "—"}</td>
                    <td className="px-4 py-3 text-muted">{l.note || "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => handleDelete(l._id)} className="text-nonveg font-semibold cursor-pointer">Delete</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}