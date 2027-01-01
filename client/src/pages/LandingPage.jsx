import { ArrowRight, Flame, IndianRupee, Sparkles, Scale, ShoppingBag, Repeat2 } from "lucide-react";
import ReachOutSection from "../components/ReachOutSection";

const FEATURES = [
  {
    icon: Scale,
    title: "Smart Goal Setup",
    desc: "Weight, height, gym days, budget & limits like paneer 2×/week. Warns against unsafe crash cuts.",
    tab: "goal",
    tint: "bg-primary-soft text-primary",
  },
  {
    icon: Repeat2,
    title: "Fully Customizable Plan",
    desc: "Remove, swap, or add any food in Breakfast, Lunch & Dinner — macros & ₹ totals update live.",
    tab: "plan",
    tint: "bg-accent-soft text-accent",
  },
  {
    icon: IndianRupee,
    title: "Real Indian Market Prices",
    desc: "Seeded IFCT foods with honest ₹/kg low–high ranges + live USDA & Open Food Facts search.",
    tab: "prices",
    tint: "bg-egg-soft text-egg",
  },
  {
    icon: ShoppingBag,
    title: "Exact Shopping List",
    desc: "Every rupee backed by a visible formula (grams ÷ 1000 × ₹/kg) so shop bills match your plan.",
    tab: "shop",
    tint: "bg-primary-soft text-primary",
  },
  {
    icon: Sparkles,
    title: "Gemini AI Chef",
    desc: "Ask in plain English for quick meal swaps — verified by MongoDB so AI never fakes calories.",
    tab: "ai",
    tint: "bg-nonveg-soft text-nonveg",
  },
  {
    icon: Flame,
    title: "Creatine-Safe Progress",
    desc: "Tracks 7-day average weight, waist cm, water & creatine streak instead of daily water noise.",
    tab: "progress",
    tint: "bg-accent-soft text-accent",
  },
];

export default function LandingPage({ onNavigate }) {
  return (
    <div className="space-y-12">
      {/* Split Hero with Floating Real Food Photography */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-4">
        <div className="lg:col-span-6 space-y-6 animate-fade-up">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-border shadow-sm text-ink">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse-dot" />
            Free • No Login • Veg &amp; Non-Veg • Live AI
          </span>

          <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-[1.08] text-ink">
            Real home food.{" "}
            <span className="bg-linear-to-r from-primary via-emerald-500 to-accent bg-clip-text text-transparent">
              Exact gym macros.
            </span>{" "}
            Honest ₹ prices.
          </h1>

          <p className="text-base text-muted leading-relaxed max-w-lg">
            Plan daily Breakfast, Lunch &amp; Dinner around dal, roti, rice, soya, paneer, eggs or chicken.
            Swap any food item live and know what your groceries actually cost before you shop.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate("goal")}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-sm font-bold bg-linear-to-r from-primary to-emerald-500 text-white shadow-lg shadow-emerald-600/25 cursor-pointer hover:scale-[1.02] transition"
            >
              Build My Free Plan <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate("prices")}
              className="px-6 py-3.5 rounded-full text-sm font-bold bg-white border border-border text-ink shadow-sm cursor-pointer hover:border-primary transition"
            >
              Explore Food &amp; Prices
            </button>
          </div>

          <div className="flex flex-wrap gap-6 pt-2 text-xs text-muted">
            <div><strong className="text-ink text-sm block">18+ Indian</strong>IFCT staples + live USDA</div>
            <div><strong className="text-ink text-sm block">₹ Formula</strong>Transparent unit pricing</div>
            <div><strong className="text-ink text-sm block">1-Click Swap</strong>Edit every meal item live</div>
          </div>
        </div>

        {/* Visual Food Photo Collage */}
        <div className="lg:col-span-6 relative grid grid-cols-2 gap-4 animate-fade-up animate-delay-1">
          <div className="col-span-2 relative rounded-3xl overflow-hidden shadow-xl border border-white/80 animate-float">
            <img
              src="/images/veg-thali.jpg"
              alt="Homemade Indian vegetarian gym thali"
              className="w-full h-56 sm:h-64 object-cover"
            />
            <div className="absolute bottom-3 left-3 right-3 bg-white/90 backdrop-blur-md rounded-2xl px-4 py-2.5 flex items-center justify-between shadow-sm">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">Veg Plan</span>
                <div className="text-xs font-extrabold text-ink">Dal, Palak, Soya &amp; 2 Phulkas</div>
              </div>
              <div className="text-right text-xs">
                <strong className="text-ink block">650 kcal</strong>
                <span className="text-primary font-bold">42g protein</span>
              </div>
            </div>
          </div>

          <div className="relative rounded-3xl overflow-hidden shadow-lg border border-white/80 animate-float-delay">
            <img
              src="/images/nonveg-bowl.jpg"
              alt="Grilled chicken and rice fitness bowl"
              className="w-full h-40 object-cover"
            />
            <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-white/90 backdrop-blur-md rounded-xl px-3 py-1.5 flex justify-between items-center text-[11px]">
              <span className="font-bold text-nonveg">Non-Veg</span>
              <strong className="text-ink">56g P</strong>
            </div>
          </div>

          <div className="relative rounded-3xl overflow-hidden shadow-lg border border-white/80 animate-float">
            <img
              src="/images/breakfast-oats.jpg"
              alt="High protein oats and fruit breakfast"
              className="w-full h-40 object-cover"
            />
            <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-white/90 backdrop-blur-md rounded-xl px-3 py-1.5 flex justify-between items-center text-[11px]">
              <span className="font-bold text-accent">Breakfast</span>
              <strong className="text-ink">39g P</strong>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards Grid */}
      <section className="space-y-5">
        <div className="text-center max-w-xl mx-auto space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-widest text-primary">Everything Included</span>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">Built for real kitchens, not boring meal charts</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f, idx) => {
            const Icon = f.icon;
            return (
              <button
                key={f.title}
                onClick={() => onNavigate(f.tab)}
                className={`modern-card rounded-3xl p-6 text-left flex flex-col justify-between gap-4 cursor-pointer animate-fade-up ${
                  idx % 3 === 1 ? "animate-delay-1" : idx % 3 === 2 ? "animate-delay-2" : ""
                }`}
              >
                <div className="space-y-3">
                  <div className={`w-11 h-11 rounded-2xl grid place-items-center ${f.tint}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-ink">{f.title}</h3>
                  <p className="text-xs text-muted leading-relaxed">{f.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                  Open {f.title.split(" ")[0]} <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Simple 3-Step Formula Band */}
      <section className="rounded-3xl bg-white border border-border shadow-sm p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-extrabold text-ink">How every calorie &amp; rupee is calculated</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-surface">
            <div className="text-primary font-black mb-1">01 • Body Math</div>
            Mifflin-St Jeor BMR × activity → safe calorie &amp; protein target with automatic crash-diet warnings.
          </div>
          <div className="p-4 rounded-2xl bg-surface">
            <div className="text-accent font-black mb-1">02 • Custom Food Swaps</div>
            Remove any item you dislike, pick another from MongoDB, and tweak grams with live recalculation.
          </div>
          <div className="p-4 rounded-2xl bg-surface">
            <div className="text-egg font-black mb-1">03 • Real ₹ Formula</div>
            Every item shows <span className="formula">grams ÷ 1000 × ₹/kg</span> plus honest low–high shop range.
          </div>
        </div>
        
      </section>
      <ReachOutSection />
    </div>
    
  );
}