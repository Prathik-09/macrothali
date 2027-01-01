import { useState } from "react";

export default function ShoppingListPage({ planData, onNavigate }) {
  const [checked, setChecked] = useState({});

  if (!planData) {
    return (
      <div className="modern-card rounded-3xl p-10 text-center space-y-3">
        <h2 className="text-xl font-extrabold">Generate a plan first</h2>
        <p className="text-sm text-muted">Your shopping list is calculated automatically from your 7-day meals.</p>
        <button
          onClick={() => onNavigate("goal")}
          className="px-5 py-2.5 rounded-full bg-primary text-white text-xs font-bold cursor-pointer"
        >
          Set My Goal →
        </button>
      </div>
    );
  }

  const { shoppingList, weeklyCost } = planData;
  const toggle = (slug) => setChecked((c) => ({ ...c, [slug]: !c[slug] }));
  const doneCount = Object.values(checked).filter(Boolean).length;

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Weekly Shopping List</h1>
          <p className="text-sm text-muted mt-0.5">
            Exact 7-day totals with the formula behind every rupee. ({doneCount}/{shoppingList.length} bought)
          </p>
        </div>
        <div className="modern-card rounded-2xl px-4 py-2.5 text-right w-full sm:w-auto">
          <div className="text-[11px] text-muted">Total Weekly Estimate</div>
          <div className="text-xl font-black text-primary">
            ₹{weeklyCost.avg}{" "}
            <span className="text-xs font-normal text-muted">(₹{weeklyCost.min}–₹{weeklyCost.max})</span>
          </div>
        </div>
      </div>

      {/* Mobile Card List (thumb-friendly while shopping!) */}
      <div className="md:hidden space-y-2.5">
        {shoppingList.map((it) => {
          const isDone = !!checked[it.slug];
          return (
            <label
              key={it.slug}
              className={`modern-card rounded-2xl p-3.5 flex items-start justify-between gap-3 cursor-pointer ${
                isDone ? "opacity-60" : ""
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <input
                  type="checkbox"
                  checked={isDone}
                  onChange={() => toggle(it.slug)}
                  className="accent-primary mt-1 w-4 h-4 shrink-0"
                />
                <div className="min-w-0">
                  <div className={`text-sm font-bold text-ink ${isDone ? "line-through" : ""}`}>
                    {it.name}
                  </div>
                  <div className="text-xs text-muted mt-0.5">Qty: <strong>{it.grams}g</strong></div>
                  <div className="mt-1"><span className="formula">{it.formula}</span></div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-sm font-black text-primary">₹{it.avgCost}</div>
                <div className="text-[10px] text-muted">₹{it.minCost}–{it.maxCost}</div>
              </div>
            </label>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block modern-card rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-surface border-b border-border">
                <th className="px-4 py-3 font-bold">Buy</th>
                <th className="px-4 py-3 font-bold">Item</th>
                <th className="px-4 py-3 font-bold">7-Day Qty</th>
                <th className="px-4 py-3 font-bold">Exact Formula</th>
                <th className="px-4 py-3 font-bold text-right">Typical ₹</th>
                <th className="px-4 py-3 font-bold text-right">Real Range</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {shoppingList.map((it) => {
                const isDone = !!checked[it.slug];
                return (
                  <tr key={it.slug} className={isDone ? "opacity-55" : ""}>
                    <td className="px-4 py-3">
                      <input type="checkbox" checked={isDone} onChange={() => toggle(it.slug)} className="accent-primary" />
                    </td>
                    <td className={`px-4 py-3 font-bold ${isDone ? "line-through" : ""}`}>{it.name}</td>
                    <td className="px-4 py-3">{it.grams}g</td>
                    <td className="px-4 py-3"><span className="formula">{it.formula}</span></td>
                    <td className="px-4 py-3 text-right font-bold">₹{it.avgCost}</td>
                    <td className="px-4 py-3 text-right text-muted">₹{it.minCost}–₹{it.maxCost}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
