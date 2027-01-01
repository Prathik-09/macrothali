import { useState } from "react";
import axios from "axios";
import { Lock, X } from "lucide-react";

export default function AuthModal({ onClose, onSuccess }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const url = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email: form.email, password: form.password }
          : form;
      const { data } = await axios.post(url, payload);

      // Save JWT & attach to all future axios requests
      localStorage.setItem("macrothali_token", data.token);
      axios.defaults.headers.common.Authorization = `Bearer ${data.token}`;
      onSuccess(data.user);
    } catch (err) {
      setError(err.response?.data?.error || "Authentication failed. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-border rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden animate-fade-up">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-primary-soft text-primary grid place-items-center">
              <Lock className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-black text-ink">
                {mode === "login" ? "Welcome back" : "Create free account"}
              </h2>
              <p className="text-[11px] text-muted">Private sync for your Progress tracker</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-surface cursor-pointer text-muted">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-1 p-1 bg-surface rounded-full border border-border">
            <button
              type="button"
              onClick={() => { setMode("login"); setError(""); }}
              className={`py-1.5 rounded-full font-bold cursor-pointer transition ${
                mode === "login" ? "bg-white text-ink shadow-sm" : "text-muted"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode("register"); setError(""); }}
              className={`py-1.5 rounded-full font-bold cursor-pointer transition ${
                mode === "register" ? "bg-white text-ink shadow-sm" : "text-muted"
              }`}
            >
              Sign Up
            </button>
          </div>

          {mode === "register" && (
            <label className="block space-y-1">
              <span className="font-semibold text-ink">Name</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your name"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface/70 border border-border focus:outline-none focus:border-primary"
              />
            </label>
          )}

          <label className="block space-y-1">
            <span className="font-semibold text-ink">Email</span>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface/70 border border-border focus:outline-none focus:border-primary"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-semibold text-ink">Password</span>
            <input
              required
              type="password"
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Min 6 characters"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface/70 border border-border focus:outline-none focus:border-primary"
            />
          </label>

          {error && (
            <div className="p-2.5 rounded-xl bg-nonveg-soft text-nonveg font-semibold">{error}</div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-full bg-gradient-to-r from-primary to-emerald-500 text-white font-bold shadow-md shadow-emerald-600/20 cursor-pointer hover:opacity-95 disabled:opacity-60"
          >
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>

          <p className="text-[11px] text-center text-muted pt-1">
            Meal planning, food prices &amp; shopping list never require login.
          </p>
        </form>
      </div>
    </div>
  );
}