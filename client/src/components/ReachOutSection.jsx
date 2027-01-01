import { useState } from "react";
import axios from "axios";
import { Mail, Send, CheckCircle2 } from "lucide-react";

const TOPICS = ["Feedback", "Wrong Food Price", "Feature Request", "General"];

export default function ReachOutSection() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    topic: "Feedback",
    message: "",
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e) {
    e.preventDefault();
    setSending(true);
    setError("");
    try {
      await axios.post("/api/contact", form);
      setSent(true);
      setForm({ name: "", email: "", topic: "Feedback", message: "" });
    } catch (err) {
      setError(err.response?.data?.error || "Could not send message. Try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="modern-card rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      {/* Left Info Column */}
      <div className="lg:col-span-5 space-y-4">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-primary-soft text-primary">
          <Mail className="w-3.5 h-3.5" /> Reach Out
        </span>
        <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-ink">
          Spotted a wrong price or want a new feature?
        </h2>
        <p className="text-sm text-muted leading-relaxed">
          MacroThali improves with real community input. Send us local food prices, missing Indian dishes,
          or ideas to make meal planning even easier for gym-goers.
        </p>
        <div className="text-xs text-muted space-y-1.5 pt-1">
          <div>• Flag local ₹/kg prices so lists stay honest</div>
          <div>• Suggest Veg, Egg, or Non-Veg meals to add</div>
          <div>• Saved directly — no login required</div>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="lg:col-span-7">
        {sent ? (
          <div className="rounded-2xl bg-primary-soft border border-emerald-200 p-8 text-center space-y-3 animate-fade-up">
            <CheckCircle2 className="w-10 h-10 text-primary mx-auto" />
            <h3 className="text-lg font-extrabold text-ink">Thanks for reaching out!</h3>
            <p className="text-xs text-muted">Your message is saved and we'll use it to keep MacroThali accurate.</p>
            <button
              onClick={() => setSent(false)}
              className="px-4 py-2 rounded-full text-xs font-bold bg-white border border-border cursor-pointer hover:border-primary"
            >
              Send another message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="font-semibold text-ink">Your Name</span>
                <input
                  required
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                  placeholder="e.g. Rahul"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface/70 border border-border focus:outline-none focus:border-primary transition"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-semibold text-ink">Email</span>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface/70 border border-border focus:outline-none focus:border-primary transition"
                />
              </label>
            </div>

            <div className="space-y-1">
              <span className="font-semibold text-ink block">Topic</span>
              <div className="flex flex-wrap gap-1.5">
                {TOPICS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => update("topic", t)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer border transition ${
                      form.topic === t
                        ? "bg-primary text-white border-primary"
                        : "bg-white border-border text-muted hover:text-ink"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <label className="space-y-1 block">
              <span className="font-semibold text-ink">Message</span>
              <textarea
                required
                rows={4}
                value={form.message}
                onChange={(e) => update("message", e.target.value)}
                placeholder="Tell us what we should add, fix, or update..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface/70 border border-border focus:outline-none focus:border-primary transition"
              />
            </label>

            {error && (
              <div className="p-2.5 rounded-xl bg-nonveg-soft text-nonveg font-semibold">{error}</div>
            )}

            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold bg-gradient-to-r from-primary to-emerald-500 text-white shadow-md shadow-emerald-600/20 cursor-pointer hover:scale-[1.02] transition disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              {sending ? "Sending..." : "Send Message"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}