import { useState } from "react";
import axios from "axios";
import { MessageCircle, X } from "lucide-react";

const QUICK_QS = [
  "Where do I start?",
  "How are prices calculated?",
  "Veg vs Non-Veg?",
  "Whey & creatine?",
];

export default function GuideBot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [msgs, setMsgs] = useState([
    {
      who: "bot",
      text: "Hi! I'm the MacroThali AI Guide Bot. Ask what each tab does, how prices work, or where to start.",
    },
  ]);

  async function ask(text) {
    const q = text.trim();
    if (!q || loading) return;
    setMsgs((prev) => [...prev, { who: "user", text: q }]);
    setInput("");
    setLoading(true);
    try {
      const { data } = await axios.post("/api/ai/guide", { question: q });
      setMsgs((prev) => [...prev, { who: "bot", text: data.answer }]);
    } catch (err) {
      const msg = err.response?.data?.error || "Could not reach AI backend. Retry in a moment.";
      setMsgs((prev) => [...prev, { who: "bot", text: msg }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* Sits cleanly above mobile bottom bar! */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-20 lg:bottom-5 right-4 lg:right-5 z-40 flex items-center gap-2 px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-full bg-linear-to-r from-primary to-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/25 cursor-pointer hover:scale-[1.03] transition"
        aria-label="Open Guide Bot"
      >
        <MessageCircle className="w-4 h-4" />
        <span className="hidden sm:inline">Guide Bot</span>
        <span className="sm:hidden">Help</span>
      </button>

      {open && (
        <div className="fixed bottom-34 lg:bottom-20 right-3 lg:right-5 z-40 w-[340px] max-w-[calc(100vw-1.5rem)] rounded-3xl bg-white border border-border shadow-2xl overflow-hidden flex flex-col animate-fade-up">
          <div className="px-4 py-3 bg-surface border-b border-border flex items-center justify-between">
            <div>
              <div className="text-xs font-extrabold text-ink">MacroThali Guide Bot</div>
              <div className="text-[11px] text-muted">Groq + Gemini AI</div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1 rounded-full hover:bg-white cursor-pointer text-muted"
              aria-label="Close Guide Bot"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 space-y-2 max-h-56 overflow-y-auto text-xs">
            {msgs.map((m, i) => (
              <div
                key={i}
                className={`px-3 py-2 rounded-2xl max-w-[90%] ${
                  m.who === "user"
                    ? "ml-auto bg-primary text-white"
                    : "bg-surface text-ink"
                }`}
              >
                {m.text}
              </div>
            ))}
            {loading && <div className="px-3 py-2 rounded-2xl bg-surface text-muted w-fit">Thinking...</div>}
          </div>

          <div className="px-3 py-2 border-t border-border bg-surface/60 flex flex-wrap gap-1.5">
            {QUICK_QS.map((q) => (
              <button
                key={q}
                onClick={() => ask(q)}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white border border-border hover:border-primary cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="p-2.5 border-t border-border flex gap-2 bg-white"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about this website..."
              className="flex-1 px-3 py-2 rounded-xl bg-surface border border-border text-xs focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              Ask
            </button>
          </form>
        </div>
      )}
    </>
  );
}
