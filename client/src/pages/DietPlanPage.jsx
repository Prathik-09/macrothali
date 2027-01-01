import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { toPng, toJpeg } from "html-to-image";
import { jsPDF } from "jspdf";
import {
  Plus,
  Repeat2,
  RotateCcw,
  Trash2,
  X,
  Download,
  BookmarkCheck,
  ChevronDown,
  FileImage,
  FileText,
} from "lucide-react";

function computeStatsFromFood(food, grams) {
  const ratio = grams / 100;
  const n = food.nutritionPer100g;
  const p = food.pricing;
  let factor, formula;

  if (p.unit === "kg" || p.unit === "L") {
    factor = grams / 1000;
    formula = `${grams}g ÷ 1000 × ₹${p.avgPrice}/${p.unit}`;
  } else if (p.unit === "dozen") {
    const gPerPc = food.slug === "whole-eggs" ? 50 : 100;
    const pcs = grams / gPerPc;
    factor = pcs / 12;
    formula = `${pcs.toFixed(1).replace(/\.0$/, "")} pcs ÷ 12 × ₹${p.avgPrice}/doz`;
  } else if (p.unit === "scoop") {
    const scoops = grams / 32;
    factor = scoops;
    formula = `${scoops.toFixed(1).replace(/\.0$/, "")} scoop × ₹${p.avgPrice}`;
  } else {
    factor = grams / 100;
    formula = `${grams}g × ₹${p.avgPrice}`;
  }

  return {
    slug: food.slug,
    name: food.name,
    dietType: food.dietType,
    grams,
    kcal: Math.round(n.kcal * ratio),
    protein: Number((n.protein * ratio).toFixed(1)),
    carbs: Number((n.carbs * ratio).toFixed(1)),
    fat: Number((n.fat * ratio).toFixed(1)),
    fiber: Number(((n.fiber || 0) * ratio).toFixed(1)),
    avgCost: Math.round(p.avgPrice * factor),
    minCost: Math.round(p.minPrice * factor),
    maxCost: Math.round(p.maxPrice * factor),
    formula,
    unit: p.unit,
    avgPrice: p.avgPrice,
    minPrice: p.minPrice,
    maxPrice: p.maxPrice,
    priceNote: p.note,
  };
}

function recalcPlan(basePlan, nextWeeklyPlan, catalogMap) {
  const sumItems = (items) =>
    items.reduce(
      (a, it) => ({
        kcal: a.kcal + it.kcal,
        protein: Number((a.protein + it.protein).toFixed(1)),
        carbs: Number((a.carbs + it.carbs).toFixed(1)),
        fat: Number((a.fat + it.fat).toFixed(1)),
        fiber: Number((a.fiber + (it.fiber || 0)).toFixed(1)),
        avgCost: a.avgCost + it.avgCost,
        minCost: a.minCost + it.minCost,
        maxCost: a.maxCost + it.maxCost,
      }),
      { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, avgCost: 0, minCost: 0, maxCost: 0 }
    );

  const updatedDays = nextWeeklyPlan.map((d) => {
    const meals = d.meals.map((m) => ({ ...m, totals: sumItems(m.items) }));
    const dayTotals = sumItems(meals.map((m) => m.totals));
    return { ...d, meals, dayTotals };
  });

  const gMap = new Map();
  for (const d of updatedDays) {
    for (const m of d.meals) {
      for (const it of m.items) {
        if (!gMap.has(it.slug)) gMap.set(it.slug, { item: it, grams: 0 });
        gMap.get(it.slug).grams += it.grams;
      }
    }
  }
  const shoppingList = Array.from(gMap.values()).map(({ item, grams }) => {
    const fullFood = catalogMap.get(item.slug);
    return fullFood ? computeStatsFromFood(fullFood, grams) : { ...item, grams };
  });
  const weeklyCost = shoppingList.reduce(
    (a, it) => ({ avg: a.avg + it.avgCost, min: a.min + it.minCost, max: a.max + it.maxCost }),
    { avg: 0, min: 0, max: 0 }
  );

  return { ...basePlan, weeklyPlan: updatedDays, shoppingList, weeklyCost };
}

export default function DietPlanPage({ planData, onPlanChange, onNavigate, user, onOpenAuth }) {
  const [selectedDay, setSelectedDay] = useState("Mon");
  const [originalPlan, setOriginalPlan] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [picker, setPicker] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportScope, setExportScope] = useState("week"); // "week" | "day"
  const [saveState, setSaveState] = useState("idle");

  const cardRef = useRef(null);      // Selected single-day card
  const fullPlanRef = useRef(null);  // Off-screen full 7-day poster

  useEffect(() => {
    if (planData && !originalPlan) setOriginalPlan(structuredClone(planData));
  }, [planData, originalPlan]);

  useEffect(() => {
    if (!planData?.input?.dietType) return;
    axios
      .get("/api/foods", { params: { diet: planData.input.dietType } })
      .then(({ data }) => setCatalog(data.foods || []))
      .catch(() => {});
  }, [planData?.input?.dietType]);

  if (!planData) {
    return (
      <div className="modern-card rounded-3xl p-10 text-center space-y-3">
        <h2 className="text-xl font-extrabold">No plan generated yet</h2>
        <p className="text-sm text-muted">Set your body stats and Veg/Non-Veg rules first.</p>
        <button
          onClick={() => onNavigate("goal")}
          className="px-5 py-2.5 rounded-full bg-primary text-white text-xs font-bold cursor-pointer"
        >
          Go to Set My Goal →
        </button>
      </div>
    );
  }

  const catalogMap = new Map(catalog.map((f) => [f.slug, f]));
  const { input, targets, weeklyPlan, weeklyCost } = planData;
  const dayIdx = Math.max(0, weeklyPlan.findIndex((d) => d.day === selectedDay));
  const dayObj = weeklyPlan[dayIdx];

  function commit(nextWeekly) {
    const updated = recalcPlan(planData, nextWeekly, catalogMap);
    onPlanChange?.(updated);
  }

  function removeItem(mealIdx, itemIdx) {
    const next = structuredClone(weeklyPlan);
    next[dayIdx].meals[mealIdx].items.splice(itemIdx, 1);
    commit(next);
  }

  function changeGrams(mealIdx, itemIdx, delta) {
    const next = structuredClone(weeklyPlan);
    const cur = next[dayIdx].meals[mealIdx].items[itemIdx];
    const newGrams = Math.max(10, cur.grams + delta);
    const fullFood = catalogMap.get(cur.slug);
    if (fullFood) {
      next[dayIdx].meals[mealIdx].items[itemIdx] = computeStatsFromFood(fullFood, newGrams);
    } else {
      const r = newGrams / Math.max(1, cur.grams);
      next[dayIdx].meals[mealIdx].items[itemIdx] = {
        ...cur,
        grams: newGrams,
        kcal: Math.round(cur.kcal * r),
        protein: Number((cur.protein * r).toFixed(1)),
        fiber: Number(((cur.fiber || 0) * r).toFixed(1)),
        avgCost: Math.round(cur.avgCost * r),
        minCost: Math.round(cur.minCost * r),
        maxCost: Math.round(cur.maxCost * r),
        formula: `${newGrams}g × rate`,
      };
    }
    commit(next);
  }

  function applyFoodPick(food) {
    if (!picker) return;
    const next = structuredClone(weeklyPlan);
    const grams = Math.max(10, Number(picker.grams) || food.homeUnit?.grams || 100);
    const newItem = computeStatsFromFood(food, grams);
    if (picker.itemIdx === null) {
      next[dayIdx].meals[picker.mealIdx].items.push(newItem);
    } else {
      next[dayIdx].meals[picker.mealIdx].items[picker.itemIdx] = newItem;
    }
    commit(next);
    setPicker(null);
  }

  function resetDay() {
    if (!originalPlan) return;
    const origDay = originalPlan.weeklyPlan.find((d) => d.day === selectedDay);
    if (!origDay) return;
    const next = structuredClone(weeklyPlan);
    next[dayIdx] = structuredClone(origDay);
    commit(next);
  }

  async function handleSavePlan() {
    if (!user) return onOpenAuth?.();
    setSaveState("saving");
    try {
      await axios.post("/api/plans/saved", { planData });
      setSaveState("saved");
      setTimeout(() => setSaveState("idle"), 2500);
    } catch {
      setSaveState("error");
    }
  }

  async function handleExport(format) {
    const node = exportScope === "week" ? fullPlanRef.current : cardRef.current;
    if (!node) return;
    setDownloading(true);
    setExportOpen(false);
    const baseName = `macrothali-${input.dietType}-${
      exportScope === "week" ? "7day-plan" : selectedDay.toLowerCase()
    }`;

    try {
      const opts = { backgroundColor: "#f7f8f6", pixelRatio: 2, cacheBust: true };

      if (format === "png") {
        const url = await toPng(node, opts);
        const a = document.createElement("a");
        a.download = `${baseName}.png`;
        a.href = url;
        a.click();
      } else if (format === "jpeg") {
        const url = await toJpeg(node, { ...opts, quality: 0.92 });
        const a = document.createElement("a");
        a.download = `${baseName}.jpg`;
        a.href = url;
        a.click();
      } else if (format === "pdf") {
        const url = await toJpeg(node, { ...opts, quality: 0.95 });
        const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();
        const props = pdf.getImageProperties(url);
        const imgH = (props.height * pageW) / props.width;

        let heightLeft = imgH;
        let position = 0;

        pdf.addImage(url, "JPEG", 0, position, pageW, imgH);
        heightLeft -= pageH;

        while (heightLeft > 0) {
          position = heightLeft - imgH;
          pdf.addPage();
          pdf.addImage(url, "JPEG", 0, position, pageW, imgH);
          heightLeft -= pageH;
        }
        pdf.save(`${baseName}.pdf`);
      }
    } catch (err) {
      alert("Export failed: " + err.message);
    } finally {
      setDownloading(false);
    }
  }

  const filteredCatalog = catalog.filter((f) =>
    f.name.toLowerCase().includes((picker?.query || "").toLowerCase())
  );

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight">My Customizable Diet Plan</h1>
          <p className="text-sm text-muted mt-0.5">
            Remove (<strong>×</strong>), adjust grams (<strong>− / +</strong>), <strong>Swap</strong>, or <strong>Add Food</strong> — macros, fiber &amp; Shopping List update live!
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleSavePlan}
            disabled={saveState === "saving"}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer border transition ${
              saveState === "saved"
                ? "bg-primary-soft text-primary border-primary"
                : "bg-white border-border hover:border-primary"
            }`}
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            {saveState === "saving"
              ? "Saving..."
              : saveState === "saved"
              ? "Saved!"
              : saveState === "error"
              ? "Retry Save"
              : user
              ? "Save Plan"
              : "Sign in to Save"}
          </button>

          <button
            onClick={resetDay}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-white border border-border cursor-pointer hover:border-primary"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Day
          </button>

          {/* Export Dropdown (All 7 Days or Single Day -> PNG / JPEG / PDF) */}
          <div className="relative">
            <button
              onClick={() => setExportOpen((o) => !o)}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-linear-to-r from-primary to-emerald-500 text-white shadow-sm cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              {downloading ? "Exporting..." : "Download"}
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {exportOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setExportOpen(false)} />
                <div className="absolute right-0 mt-2 w-60 z-40 rounded-2xl bg-white border border-border shadow-xl p-3 space-y-2.5 animate-fade-up">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted px-1">
                    What to download
                  </div>
                  <div className="grid grid-cols-2 gap-1 bg-surface p-1 rounded-xl border border-border text-xs">
                    <button
                      onClick={() => setExportScope("week")}
                      className={`py-1.5 rounded-lg font-bold cursor-pointer transition ${
                        exportScope === "week" ? "bg-white text-ink shadow-sm" : "text-muted"
                      }`}
                    >
                      All 7 Days
                    </button>
                    <button
                      onClick={() => setExportScope("day")}
                      className={`py-1.5 rounded-lg font-bold cursor-pointer transition ${
                        exportScope === "day" ? "bg-white text-ink shadow-sm" : "text-muted"
                      }`}
                    >
                      Only {selectedDay}
                    </button>
                  </div>

                  <div className="space-y-1 text-xs">
                    <button
                      onClick={() => handleExport("png")}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-surface font-semibold cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <FileImage className="w-4 h-4 text-primary" /> PNG Image
                      </span>
                      <span className="text-[10px] text-muted">Sharpest</span>
                    </button>
                    <button
                      onClick={() => handleExport("jpeg")}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-surface font-semibold cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <FileImage className="w-4 h-4 text-accent" /> JPEG Image
                      </span>
                      <span className="text-[10px] text-muted">Small size</span>
                    </button>
                    <button
                      onClick={() => handleExport("pdf")}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-surface font-semibold cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <FileText className="w-4 h-4 text-nonveg" /> PDF Document
                      </span>
                      <span className="text-[10px] text-muted">Printable A4</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            onClick={() => onNavigate("shop")}
            className="px-4 py-2 rounded-full text-xs font-bold bg-surface border border-border cursor-pointer"
          >
            Shopping List (₹{weeklyCost.avg}) →
          </button>
        </div>
      </div>

      {targets.warning && (
        <div className="p-4 rounded-2xl bg-egg-soft border border-amber-200 text-egg text-xs font-semibold">
          ⚠️ {targets.warning}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="modern-card rounded-2xl p-4">
          <div className="text-xs text-muted">Target Calories</div>
          <div className="text-xl font-black">{targets.targetKcal} kcal</div>
        </div>
        <div className="modern-card rounded-2xl p-4">
          <div className="text-xs text-muted">Target Protein</div>
          <div className="text-xl font-black text-primary">{targets.macros.proteinG}g / day</div>
          <div className="text-[11px] text-muted">Fiber goal: {targets.macros.fiberG || 28}g/day</div>
        </div>
        <div className="modern-card rounded-2xl p-4">
          <div className="text-xs text-muted">Daily Water</div>
          <div className="text-xl font-black">{targets.waterLiters} L</div>
        </div>
        <div className="modern-card rounded-2xl p-4">
          <div className="text-xs text-muted">Weekly Cost</div>
          <div className="text-xl font-black text-accent">
            ₹{weeklyCost.avg}{" "}
            <span className="text-[11px] font-normal text-muted">(₹{weeklyCost.min}–{weeklyCost.max})</span>
          </div>
        </div>
      </div>

      {/* Day Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        {weeklyPlan.map((d) => (
          <button
            key={d.day}
            onClick={() => setSelectedDay(d.day)}
            className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer border whitespace-nowrap transition ${
              d.day === selectedDay
                ? "bg-primary text-white border-primary shadow-sm"
                : "bg-white border-border text-muted hover:text-ink"
            }`}
          >
            {d.day} • {d.dayTotals.kcal} kcal • {d.dayTotals.protein}g P • {d.dayTotals.fiber || 0}g F
          </button>
        ))}
      </div>

      {/* Visible Selected-Day Interactive Card */}
      <div ref={cardRef} className="p-4 rounded-3xl bg-bg border border-border space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              MacroThali • {selectedDay} ({input.dietType})
            </span>
            <div className="text-sm font-black">
              {dayObj.dayTotals.kcal} kcal • {dayObj.dayTotals.protein}g P • {dayObj.dayTotals.fiber || 0}g Fiber • ~₹{dayObj.dayTotals.avgCost}/day
            </div>
          </div>
          <div className="text-[11px] text-muted">
            Goal: {targets.targetKcal} kcal • {targets.macros.proteinG}g P • {targets.macros.fiberG || 28}g Fiber
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {dayObj.meals.map((m, mIdx) => (
            <div key={m.slot} className="modern-card rounded-3xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary">{m.slot}</span>
                  <button
                    onClick={() => setPicker({ mealIdx: mIdx, itemIdx: null, query: "", grams: 50 })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-soft text-primary text-[11px] font-bold cursor-pointer hover:opacity-85"
                  >
                    <Plus className="w-3 h-3" /> Add Food
                  </button>
                </div>
                <h3 className="text-base font-extrabold leading-snug">{m.title}</h3>

                <ul className="space-y-2 text-xs">
                  {m.items.map((it, iIdx) => (
                    <li key={`${it.slug}-${iIdx}`} className="p-2.5 rounded-2xl bg-surface/75 space-y-1.5">
                      <div className="flex justify-between items-start gap-2">
                        <strong className="leading-snug text-ink">{it.name}</strong>
                        <span className="shrink-0 font-bold text-ink">₹{it.avgCost}</span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="inline-flex items-center gap-1 bg-white rounded-full border border-border px-1.5 py-0.5">
                          <button onClick={() => changeGrams(mIdx, iIdx, -10)} className="w-5 h-5 rounded-full hover:bg-surface font-bold cursor-pointer">−</button>
                          <span className="font-bold min-w-9.5 text-center">{it.grams}g</span>
                          <button onClick={() => changeGrams(mIdx, iIdx, 10)} className="w-5 h-5 rounded-full hover:bg-surface font-bold cursor-pointer">+</button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setPicker({ mealIdx: mIdx, itemIdx: iIdx, query: "", grams: it.grams })}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white border border-border text-[10px] font-bold cursor-pointer hover:border-primary"
                          >
                            <Repeat2 className="w-3 h-3" /> Swap
                          </button>
                          <button
                            onClick={() => removeItem(mIdx, iIdx)}
                            className="p-1 rounded-full bg-white border border-border text-nonveg cursor-pointer hover:bg-nonveg-soft"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap justify-between items-center text-[11px] text-muted gap-1">
                        <span>{it.kcal} kcal • {it.protein}g P • {it.fiber || 0}g F</span>
                        <span className="formula">{it.formula}</span>
                      </div>
                    </li>
                  ))}
                  {m.items.length === 0 && (
                    <li className="text-center py-4 text-muted bg-surface/50 rounded-2xl">
                      Empty meal — click <strong>+ Add Food</strong>!
                    </li>
                  )}
                </ul>
              </div>

              <div className="pt-2.5 border-t border-border flex justify-between text-xs font-extrabold">
                <span>
                  {m.totals.kcal} kcal • <span className="text-primary">{m.totals.protein}g P</span> • {m.totals.fiber || 0}g F
                </span>
                <span className="text-accent">~₹{m.totals.avgCost}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {targets.notes?.length > 0 && (
        <div className="modern-card rounded-2xl p-4 text-xs text-muted space-y-1">
          {targets.notes.map((n, i) => (
            <div key={i}>• {n}</div>
          ))}
        </div>
      )}

      {/* Off-screen FULL 7-DAY POSTER (rendered cleanly for PNG / JPEG / PDF exports!) */}
      <div
        aria-hidden="true"
        style={{ position: "fixed", left: "-10000px", top: 0, width: "960px", pointerEvents: "none", zIndex: -1 }}
      >
        <div ref={fullPlanRef} style={{ background: "#f7f8f6", padding: "28px", fontFamily: "Segoe UI, Inter, Arial, sans-serif", color: "#0f172a" }}>
          <div style={{ background: "#ffffff", border: "1px solid #e4e7e2", borderRadius: "20px", padding: "20px 24px", marginBottom: "18px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: "12px", fontWeight: 800, color: "#16a34a", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                MacroThali • 7-Day Custom Diet Plan ({input.dietType.toUpperCase()})
              </div>
              <div style={{ fontSize: "24px", fontWeight: 900, marginTop: "4px" }}>
                {targets.targetKcal} kcal • {targets.macros.proteinG}g Protein • {targets.macros.fiberG || 28}g Fiber / day
              </div>
              <div style={{ fontSize: "12px", color: "#5b6472", marginTop: "4px" }}>
                Water: {targets.waterLiters}L/day {input.takesCreatine ? "• Creatine: 3–5g/day (0 kcal)" : ""} • Goal: {input.weightKg} kg → {input.goalWeightKg} kg
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "11px", color: "#5b6472" }}>Est. Weekly Cost</div>
              <div style={{ fontSize: "22px", fontWeight: 900, color: "#ea580c" }}>₹{weeklyCost.avg}</div>
              <div style={{ fontSize: "11px", color: "#5b6472" }}>Range ₹{weeklyCost.min}–₹{weeklyCost.max}</div>
            </div>
          </div>

          <div style={{ display: "grid", gap: "10px" }}>
            {weeklyPlan.map((d) => (
              <div
                key={d.day}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e4e7e2",
                  borderRadius: "16px",
                  padding: "14px 16px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", borderBottom: "1px solid #eef1ec", paddingBottom: "6px" }}>
                  <strong style={{ fontSize: "15px", color: "#16a34a" }}>{d.day}</strong>
                  <span style={{ fontSize: "12px", fontWeight: 800 }}>
                    {d.dayTotals.kcal} kcal • {d.dayTotals.protein}g P • {d.dayTotals.fiber || 0}g Fiber • ~₹{d.dayTotals.avgCost}
                  </span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", fontSize: "11px" }}>
                  {d.meals.map((m) => (
                    <div key={m.slot} style={{ background: "#f7f8f6", borderRadius: "10px", padding: "8px 10px" }}>
                      <div style={{ fontSize: "10px", fontWeight: 800, color: "#5b6472", textTransform: "uppercase" }}>{m.slot}</div>
                      <div style={{ fontWeight: 700, margin: "2px 0 4px", color: "#0f172a" }}>{m.title}</div>
                      {m.items.map((it, idx) => (
                        <div key={idx} style={{ color: "#334155", lineHeight: 1.35 }}>
                          • {it.name} ({it.grams}g) — ₹{it.avgCost}
                        </div>
                      ))}
                      <div style={{ marginTop: "5px", fontWeight: 700, color: "#16a34a" }}>
                        {m.totals.kcal} kcal • {m.totals.protein}g P • {m.totals.fiber || 0}g F
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: "14px", textAlign: "center", fontSize: "11px", color: "#5b6472" }}>
            Generated by MacroThali • Real home food, exact macros &amp; honest Indian ₹ retail prices. General fitness guide, not medical advice.
          </div>
        </div>
      </div>

      {/* Food Swap / Add Modal */}
      {picker && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-border rounded-3xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden animate-fade-up">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <h3 className="text-base font-black">
                  {picker.itemIdx === null ? "Add Food to Meal" : "Swap Food Item"}
                </h3>
                <p className="text-xs text-muted">Showing {input.dietType}-friendly foods from MongoDB</p>
              </div>
              <button onClick={() => setPicker(null)} className="p-1.5 rounded-full hover:bg-surface cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-border flex gap-2">
              <input
                type="text"
                autoFocus
                value={picker.query}
                onChange={(e) => setPicker({ ...picker, query: e.target.value })}
                placeholder="Search dal, paneer, oats, chicken, eggs..."
                className="flex-1 px-3 py-2 rounded-xl bg-surface border border-border text-xs focus:outline-none"
              />
              <label className="flex items-center gap-1.5 text-xs bg-surface px-3 rounded-xl border border-border">
                <span className="text-muted">g:</span>
                <input
                  type="number"
                  min="10"
                  max="500"
                  value={picker.grams}
                  onChange={(e) => setPicker({ ...picker, grams: e.target.value })}
                  className="w-14 bg-transparent font-bold focus:outline-none"
                />
              </label>
            </div>

            <div className="p-3 overflow-y-auto space-y-2">
              {filteredCatalog.map((f) => {
                const preview = computeStatsFromFood(f, Math.max(10, Number(picker.grams) || 50));
                return (
                  <button
                    key={f.slug}
                    onClick={() => applyFoodPick(f)}
                    className="w-full text-left p-3 rounded-2xl border border-border hover:border-primary hover:bg-primary-soft/30 flex justify-between items-center gap-3 cursor-pointer transition"
                  >
                    <div>
                      <div className="text-xs font-bold text-ink">{f.name}</div>
                      <div className="text-[11px] text-muted">
                        {preview.grams}g → {preview.kcal} kcal • {preview.protein}g P • {preview.fiber}g F • {f.source}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-extrabold text-primary">₹{preview.avgCost}</div>
                      <div className="text-[10px] text-muted">Pick →</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}