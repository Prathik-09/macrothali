import { useState } from "react";
import axios from "axios";
import { Camera, Upload } from "lucide-react";

// Shrinks 4 MB phone photo -> ~60 KB JPEG in browser to save free AI credits!
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const maxW = 800;
      const scale = Math.min(1, maxW / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
      URL.revokeObjectURL(url);
      resolve({ preview: dataUrl, base64: dataUrl.split(",")[1] });
    };
    img.onerror = reject;
    img.src = url;
  });
}

export default function PlateCheckCard({ plannedMeal }) {
  const [preview, setPreview] = useState("");
  const [base64, setBase64] = useState("");
  const [oilLevel, setOilLevel] = useState("normal");
  const [plannedKcal, setPlannedKcal] = useState(plannedMeal?.totals?.kcal || 550);
  const [plannedProtein, setPlannedProtein] = useState(plannedMeal?.totals?.protein || 35);
  const [plannedFiber, setPlannedFiber] = useState(plannedMeal?.totals?.fiber || 8);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onPickFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setResult(null);
    setError("");
    const compressed = await compressImage(file);
    setPreview(compressed.preview);
    setBase64(compressed.base64);
  }

  async function handleAnalyze() {
    if (!base64) return setError("Upload a meal photo first.");
    setLoading(true);
    setError("");
    try {
      const { data } = await axios.post("/api/ai/plate-check", {
        imageBase64: base64,
        mimeType: "image/jpeg",
        oilLevel,
        plannedKcal: Number(plannedKcal),
        plannedProtein: Number(plannedProtein),
        plannedFiber: Number(plannedFiber),
      });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.error || "Plate check failed. Retry in a moment.");
    } finally {
      setLoading(false);
    }
  }

  const fmtDiff = (n, unit) => `${n > 0 ? "+" : ""}${n}${unit}`;

  return (
    <div className="modern-card rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap justify-between items-start gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-accent-soft text-accent">
            <Camera className="w-3.5 h-3.5" /> Off-Plan Plate Check
          </span>
          <h2 className="text-lg font-black mt-1">Ate something outside your plan?</h2>
          <p className="text-xs text-muted">
            Snap a photo to see rough calories, protein, fiber &amp; how much <strong>extra</strong> you had vs your planned meal. (Max 5 scans/day)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="border-2 border-dashed border-border rounded-2xl bg-surface/50 p-4 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary min-h-47.5 overflow-hidden">
          {preview ? (
            <img src={preview} alt="Meal preview" className="max-h-48 rounded-xl object-cover" />
          ) : (
            <>
              <Upload className="w-6 h-6 text-primary" />
              <span className="text-xs font-bold">Tap to upload or take meal photo</span>
              <span className="text-[11px] text-muted">Auto-compressed to ~60 KB in your browser</span>
            </>
          )}
          <input type="file" accept="image/*" capture="environment" onChange={onPickFile} className="hidden" />
        </label>

        <div className="space-y-3 text-xs">
          <div>
            <span className="font-bold block mb-1.5">Oil / Tadka used?</span>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                ["light", "Light (1 tsp)"],
                ["normal", "Home (2 tsp)"],
                ["heavy", "Heavy / Out"],
              ].map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setOilLevel(k)}
                  className={`py-2 px-1 rounded-xl border font-semibold cursor-pointer ${
                    oilLevel === k ? "bg-primary text-white border-primary" : "bg-white border-border text-muted"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1">
              <span className="text-muted">Plan kcal</span>
              <input type="number" value={plannedKcal} onChange={(e) => setPlannedKcal(e.target.value)} className="w-full rounded-xl bg-surface border border-border px-2.5 py-2" />
            </label>
            <label className="space-y-1">
              <span className="text-muted">Plan P (g)</span>
              <input type="number" value={plannedProtein} onChange={(e) => setPlannedProtein(e.target.value)} className="w-full rounded-xl bg-surface border border-border px-2.5 py-2" />
            </label>
            <label className="space-y-1">
              <span className="text-muted">Plan Fiber</span>
              <input type="number" value={plannedFiber} onChange={(e) => setPlannedFiber(e.target.value)} className="w-full rounded-xl bg-surface border border-border px-2.5 py-2" />
            </label>
          </div>

          <button
            onClick={handleAnalyze}
            disabled={loading || !base64}
            className="w-full py-3 rounded-full bg-linear-to-r from-primary to-emerald-500 text-white font-bold cursor-pointer disabled:opacity-50"
          >
            {loading ? "Analyzing plate..." : "Check What I Had Extra →"}
          </button>
        </div>
      </div>

      {error && <div className="p-3 rounded-xl bg-nonveg-soft text-nonveg text-xs font-semibold">{error}</div>}

      {result && (
        <div className="space-y-3 pt-2 border-t border-border animate-fade-up">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-3 rounded-2xl bg-surface">
              <div className="text-muted">Estimated Plate</div>
              <div className="text-base font-black">{result.total.kcal} kcal</div>
              <div className="text-[10px] text-muted">Range: {result.range.minKcal}–{result.range.maxKcal}</div>
            </div>
            <div className={`p-3 rounded-2xl ${result.diffVsPlan.extraKcal > 50 ? "bg-nonveg-soft text-nonveg" : "bg-primary-soft text-primary"}`}>
              <div>vs Planned kcal</div>
              <div className="text-base font-black">{fmtDiff(result.diffVsPlan.extraKcal, " kcal")}</div>
            </div>
            <div className="p-3 rounded-2xl bg-surface">
              <div className="text-muted">Protein ({result.total.protein}g)</div>
              <div className="text-base font-black text-primary">{fmtDiff(result.diffVsPlan.extraProtein, "g")}</div>
            </div>
            <div className="p-3 rounded-2xl bg-surface">
              <div className="text-muted">Fiber ({result.total.fiber}g)</div>
              <div className="text-base font-black">{fmtDiff(result.diffVsPlan.extraFiber, "g")}</div>
            </div>
          </div>

          <div className="divide-y divide-border text-xs bg-surface/50 rounded-2xl px-4">
            {result.items.map((it, i) => (
              <div key={i} className="py-2 flex flex-wrap justify-between gap-2">
                <span>
                  <strong>{it.name}</strong> (~{it.estimatedGrams}g)
                  <span className="ml-2 px-1.5 py-0.5 rounded-full bg-white border border-border text-[10px]">{it.confidence}</span>
                </span>
                <span className="text-muted">{it.kcal} kcal • {it.protein}g P • {it.fiber}g Fiber</span>
              </div>
            ))}
            <div className="py-2 flex justify-between text-muted">
              <span>{result.oilAdded.label}</span>
              <span>+{result.oilAdded.kcal} kcal</span>
            </div>
          </div>

          <div className="text-xs text-muted flex flex-wrap justify-between gap-2">
            <span>💡 {result.tip}</span>
            <span>Scans left today: <strong>{result.scansRemainingToday}</strong></span>
          </div>
        </div>
      )}
    </div>
  );
}