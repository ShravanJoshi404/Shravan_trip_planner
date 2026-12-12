"use client";

import { useState } from "react";
import { quoteResponseSchema } from "@/lib/quotes";

type QuoteState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; quote: string; author: string; source: string; model: string }
  | { status: "error"; message: string };

/**
 * "Show me a quote" button: checks the Gemini connection end to end.
 * The browser only talks to our own /api/quote route; the API key stays
 * on the server.
 */
export function QuoteButton() {
  const [state, setState] = useState<QuoteState>({ status: "idle" });

  async function showQuote() {
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/quote", { method: "POST" });
      const data = await res.json();
      const parsed = quoteResponseSchema.safeParse(data);
      if (!res.ok || !parsed.success) {
        setState({
          status: "error",
          message: typeof data?.error === "string" ? data.error : "Could not load a quote. Try again.",
        });
        return;
      }
      setState({ status: "done", ...parsed.data });
    } catch {
      setState({
        status: "error",
        message: "Couldn't reach the server. Is it running?",
      });
    }
  }

  return (
    <div className="mt-8 flex flex-col items-center gap-4">
      <button
        type="button"
        onClick={showQuote}
        disabled={state.status === "loading"}
        className="rounded-full bg-amber-300 px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-70"
      >
        {state.status === "loading" ? "Thinking…" : "Show me a quote"}
      </button>

      <div aria-live="polite" className="w-full">
        {state.status === "done" && (
          <figure className="rounded-xl border border-white/15 bg-slate-950/40 p-4 text-left backdrop-blur-sm">
            <blockquote className="text-white/90">&ldquo;{state.quote}&rdquo;</blockquote>
            <figcaption className="mt-2 text-xs text-emerald-300"><p className="text-sm font-semibold text-amber-200">{state.author}</p><p className="mb-2 text-white/60">{state.source}</p>
              ✓ Gemini is connected · {state.model}
            </figcaption>
          </figure>
        )}
        {state.status === "error" && (
          <p className="rounded-xl border border-rose-300/30 bg-rose-950/50 p-4 text-left text-sm text-rose-100 backdrop-blur-sm">
            {state.message}
          </p>
        )}
      </div>
    </div>
  );
}
