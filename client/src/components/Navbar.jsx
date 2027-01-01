import { useState } from "react";
import {
  LogOut,
  User,
  Menu,
  X,
  Target,
  UtensilsCrossed,
  IndianRupee,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from "lucide-react";

const TABS = [
  { id: "goal", label: "Set My Goal", short: "Goal", desc: "Body, diet & caps", icon: Target },
  { id: "plan", label: "My Diet Plan", short: "Plan", desc: "Swap & edit meals", icon: UtensilsCrossed },
  { id: "prices", label: "Food & Prices", short: "Prices", desc: "IFCT + live APIs", icon: IndianRupee },
  { id: "shop", label: "Shopping List", short: "Shop", desc: "Weekly ₹ math", icon: ShoppingBag },
  { id: "ai", label: "Ask AI Chef", short: "AI Chef", desc: "Swap & plate check", icon: Sparkles },
  { id: "progress", label: "Progress", short: "Track", desc: "Private check-ins", icon: TrendingUp },
];

const BOTTOM_TABS = TABS.slice(0, 5); // Goal, Plan, Prices, Shop, AI Chef (Progress is in top menu!)

export default function Navbar({ activePage, onNavigate, user, onOpenAuth, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);

  function go(id) {
    onNavigate(id);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border/80 bg-white/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-15 sm:h-16 flex items-center justify-between gap-2">
          {/* Logo always returns to Landing Page (NO Home link!) */}
          <button
            onClick={() => go("landing")}
            className="flex items-center gap-2 text-left cursor-pointer shrink-0 group"
            title="Back to Landing Page"
          >
            <span className="w-9 h-9 rounded-xl bg-linear-to-br from-primary to-emerald-500 text-white grid place-items-center font-black text-base shadow-md shadow-emerald-600/20 group-hover:scale-105 transition">
              M
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-extrabold tracking-tight text-ink">MacroThali</span>
              <span className="hidden sm:block text-[11px] text-muted">Home Food • Exact Macros</span>
            </span>
          </button>

          {/* Desktop Pill Nav */}
          <nav className="hidden lg:flex items-center gap-1 bg-surface/80 p-1 rounded-full border border-border">
            {TABS.map((t) => {
              const active = activePage === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => go(t.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                    active ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Auth + Mobile Hamburger Menu Button */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <div className="flex items-center gap-1 bg-surface border border-border rounded-full pl-2.5 pr-1 py-1 text-xs">
                <User className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="font-bold text-ink max-w-18 sm:max-w-24 truncate">{user.name}</span>
                <button
                  onClick={onLogout}
                  className="p-1.5 rounded-full hover:bg-white text-muted hover:text-nonveg cursor-pointer"
                  title="Logout"
                  aria-label="Logout"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="px-3.5 py-2 rounded-full text-xs font-bold bg-surface border border-border text-ink cursor-pointer hover:border-primary transition"
              >
                Sign In
              </button>
            )}

            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="lg:hidden p-2 rounded-xl bg-surface border border-border text-ink cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-Down Drawer Menu */}
        {menuOpen && (
          <div className="lg:hidden border-t border-border bg-white shadow-xl animate-fade-up">
            <div className="p-3 grid grid-cols-2 gap-2">
              {TABS.map((t) => {
                const Icon = t.icon;
                const active = activePage === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => go(t.id)}
                    className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 cursor-pointer transition ${
                      active
                        ? "bg-primary-soft border-primary text-ink"
                        : "bg-surface/60 border-border text-ink hover:border-primary/40"
                    }`}
                  >
                    <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${active ? "text-primary" : "text-muted"}`} />
                    <span className="min-w-0">
                      <span className="block text-xs font-bold leading-tight">{t.label}</span>
                      <span className="block text-[10px] text-muted mt-0.5 truncate">{t.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Mobile App-Style Bottom Navigation Bar (thumb-friendly!) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-xl border-t border-border shadow-[0_-4px_20px_rgba(15,23,42,0.06)] safe-pb"
        aria-label="Mobile bottom navigation"
      >
        <div className="grid grid-cols-5 h-16">
          {BOTTOM_TABS.map((t) => {
            const Icon = t.icon;
            const active = activePage === t.id;
            return (
              <button
                key={t.id}
                onClick={() => go(t.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer transition ${
                  active ? "text-primary" : "text-muted"
                }`}
              >
                <span
                  className={`p-1.5 rounded-xl transition ${
                    active ? "bg-primary-soft text-primary" : ""
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span>{t.short}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
