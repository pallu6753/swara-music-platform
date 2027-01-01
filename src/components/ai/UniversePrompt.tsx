import { Sparkles, Mic, ArrowRight } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { AI_UNIVERSE_PROMPTS } from "@/lib/mock-data";

export function UniversePrompt({
  compact = false,
  value: controlledValue,
  onChange,
  onSubmitPrompt,
  loading = false,
}: {
  compact?: boolean;
  value?: string;
  onChange?: (val: string) => void;
  onSubmitPrompt?: (prompt: string) => void;
  loading?: boolean;
}) {
  const [internalValue, setInternalValue] = useState("");
  const navigate = useNavigate();
  const value = controlledValue ?? internalValue;

  const setVal = (v: string) => {
    if (onChange) onChange(v);
    else setInternalValue(v);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    if (onSubmitPrompt) {
      onSubmitPrompt(trimmed);
    } else {
      void navigate({ to: "/create", search: { prompt: trimmed } });
    }
  };

  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      <form
        onSubmit={handleSubmit}
        className="group relative overflow-hidden rounded-2xl border border-border bg-card p-1 shadow-sm transition focus-within:border-accent/50 focus-within:ring-2 focus-within:ring-accent/15"
      >
        <div className="flex items-center gap-2 rounded-xl px-3 py-2">
          <Sparkles className="h-5 w-5 shrink-0 text-accent" />
          <input
            value={value}
            onChange={(e) => setVal(e.target.value)}
            placeholder="Ask Swara AI — generate chords, write Kannada/Hindi/English lyrics…"
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground sm:text-base"
          />
          <button
            type="button"
            aria-label="Voice prompt"
            onClick={() => setVal("Write a warm acoustic Kannada chorus about monsoon rain")}
            className="hidden h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground sm:flex"
            title="Fill sample voice prompt"
          >
            <Mic className="h-4 w-4" />
          </button>
          <button
            type="submit"
            disabled={loading || !value.trim()}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 text-xs font-semibold text-accent-foreground shadow-sm transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Generating…" : "Generate"} <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>

      {!compact && (
        <div className="scrollbar-hidden flex gap-2 overflow-x-auto pb-1">
          {AI_UNIVERSE_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setVal(p)}
              className="shrink-0 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs text-muted-foreground transition hover:border-accent/40 hover:text-foreground"
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
