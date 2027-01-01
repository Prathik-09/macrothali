import { useEffect, useState } from "react";
import axios from "axios";

export default function FoodPricesPage() {
  const [foods, setFoods] = useState([]);
  const [q, setQ] = useState("");
  const [diet, setDiet] = useState("");
  const [liveStatus, setLiveStatus] = useState("");

  async function loadFoods(search = q, d = diet) {
    const params = {};
    if (search) params.q = search;
    if (d) params.diet = d;
    const { data } = await axios.get("/api/foods", { params });
    setFoods(data.foods || []);
    setLiveStatus("");
  }

  async function searchLive(source) {
    if (q.trim().length < 2) return setLiveStatus("Type at least 2 letters to search live APIs.");
    setLiveStatus(`Searching ${source === "off" ? "Open Food Facts" : "USDA"} live...`);
    try {
      const { data } = await axios.get("/api/foods/live", { params: { q, source } });
      setFoods(data.foods || []);
      setLiveStatus(
        data.fromCache
          ? `Found ${data.count} item(s) in your MongoDB cache (instant!)`
          : `Fetched ${data.count} LIVE item(s) & saved into MongoDB!`
      );
    } catch {
      setLiveStatus("Live API request failed — try again.");
    }
  }

  useEffect(() => {
    loadFoods();
  }, []);

  const badge = (t) =>
    t === "non-veg"
      ? "bg-nonveg-soft text-nonveg"
      : t === "egg"
      ? "bg-egg-soft text-egg"
      : "bg-primary-soft text-primary";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">Food &amp; Realistic Market Prices</h1>
        <p className="text-sm text-muted mt-1">Seeded Indian IFCT foods with ₹/kg ranges + live USDA / Open Food Facts lookup.</p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-4 flex flex-wrap gap-2 items-center">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search paneer, soya, chicken, avocado, oats..."
          className="flex-1 min-w-45 px-3 py-2 rounded-xl bg-bg border border-border text-xs"
        />
        <select
          value={diet}
          onChange={(e) => {
            setDiet(e.target.value);
            loadFoods(q, e.target.value);
          }}
          className="px-3 py-2 rounded-xl bg-bg border border-border text-xs"
        >
          <option value="">All Diets</option>
          <option value="vegan">Vegan</option>
          <option value="veg">Veg</option>
          <option value="egg">Veg + Eggs</option>
          <option value="non-veg">Non-Veg</option>
        </select>
        <button onClick={() => loadFoods()} className="px-3.5 py-2 rounded-xl bg-primary text-[#fbf8f3] text-xs font-bold cursor-pointer">
          Search DB
        </button>
        <button onClick={() => searchLive("usda")} className="px-3 py-2 rounded-xl bg-surface border border-border text-xs font-semibold cursor-pointer">
          Live USDA
        </button>
        <button onClick={() => searchLive("off")} className="px-3 py-2 rounded-xl bg-surface border border-border text-xs font-semibold cursor-pointer">
          Live Brands
        </button>
      </div>

      {liveStatus && <div className="text-xs font-semibold text-primary">{liveStatus}</div>}

      {/* Mobile Card View */}
      <div className="md:hidden space-y-2.5">
        {foods.map((f) => (
          <div key={f.slug} className="modern-card rounded-2xl p-3.5 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="font-bold text-sm text-ink leading-snug">{f.name}</div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${badge(f.dietType)}`}>
                {f.dietType}
              </span>
            </div>
            <div className="text-xs text-muted">
              {f.nutritionPer100g.kcal} kcal • {f.nutritionPer100g.protein}g P • {f.nutritionPer100g.fiber || 0}g Fiber / 100g
            </div>
            <div className="flex items-center justify-between pt-1.5 border-t border-border text-xs">
              <strong className="text-primary">
                {f.pricing.avgPrice > 0 ? `₹${f.pricing.avgPrice}/${f.pricing.unit}` : "Not listed"}
              </strong>
              <span className="text-muted">
                {f.pricing.avgPrice > 0 ? `Range: ₹${f.pricing.minPrice}–₹${f.pricing.maxPrice}` : f.source}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block modern-card rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-surface border-b border-border">
                <th className="px-4 py-3 font-bold">Food Item</th>
                <th className="px-4 py-3 font-bold">Type</th>
                <th className="px-4 py-3 font-bold">Per 100g</th>
                <th className="px-4 py-3 font-bold">Avg Price</th>
                <th className="px-4 py-3 font-bold">Real Range</th>
                <th className="px-4 py-3 font-bold">Source / Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {foods.map((f) => (
                <tr key={f.slug}>
                  <td className="px-4 py-3 font-bold">{f.name}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${badge(f.dietType)}`}>{f.dietType}</span>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {f.nutritionPer100g.kcal} kcal • {f.nutritionPer100g.protein}g P • {f.nutritionPer100g.fiber || 0}g Fiber
                  </td>
                  <td className="px-4 py-3 font-bold">
                    {f.pricing.avgPrice > 0 ? `₹${f.pricing.avgPrice}/${f.pricing.unit}` : "Not listed"}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {f.pricing.avgPrice > 0 ? `₹${f.pricing.minPrice}–₹${f.pricing.maxPrice}` : "—"}
                  </td>
                  <td className="px-4 py-3 text-muted">{f.source} • {f.pricing.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}