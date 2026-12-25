"use client";

import { useEffect, useRef, useState } from "react";
import Sources from "@/components/sources";
import { post } from "@/lib/post";
import type { AskResponse, Category } from "@/lib/types";

const SUGGESTED = [
  "Can I work more than 48 hours a fortnight during semester break?",
  "Do I qualify for Medicare as an Indian student?",
  "I'm finishing a Masters in IT in Melbourne. What are my PR options?",
  "What happens to my visa if I fail a unit?",
];

const CATEGORIES: Record<Category, { label: string; className: string }> = {
  visa_conditions: { label: "Visa conditions", className: "bg-blue-500/15 text-blue-300" },
  work_rights: { label: "Work rights", className: "bg-emerald-500/15 text-emerald-300" },
  pr_pathway: { label: "PR pathway", className: "bg-violet-500/15 text-violet-300" },
  entitlements: { label: "Health cover", className: "bg-amber-500/15 text-amber-300" },
};

type Turn = { id: number; question: string; response?: AskResponse; error?: string };

export default function Chat() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const latest = useRef<HTMLElement>(null);

  useEffect(() => {
    latest.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [turns.length]);

  async function ask(text: string) {
    const question = text.trim();
    if (!question || loading) return;
    const id = turns.length;
    const history = turns
      .filter((t) => t.response)
      .slice(-3)
      .map((t) => ({ question: t.question, answer: t.response!.answer }));

    setInput("");
    setLoading(true);
    setTurns((all) => [...all, { id, question }]);
    let result: Partial<Turn>;
    try {
      result = { response: await post<AskResponse>("/api/ask", { question, history }) };
    } catch (error) {
      result = { error: (error as Error).message };
    }
    setTurns((all) => all.map((t) => (t.id === id ? { ...t, ...result } : t)));
    setLoading(false);
  }

  return (
    <>
      <div className="flex-1 pb-6">
        {turns.length === 0 && (
          <section className="pt-10">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Know your rights.
              <br />
              Know your path.
            </h1>
            <p className="mt-3 text-muted">
              Ask about your visa, work rights, health cover or PR pathway in Australia. Answers link to the official
              source.
            </p>
            <div className="mt-7 grid gap-2.5">
              {SUGGESTED.map((q) => (
                <button
                  key={q}
                  onClick={() => ask(q)}
                  className="cursor-pointer rounded-lg border border-line bg-panel px-4 py-3 text-left text-sm hover:border-accent"
                >
                  {q}
                </button>
              ))}
            </div>
          </section>
        )}

        {turns.map((turn, i) => (
          <article key={turn.id} ref={i === turns.length - 1 ? latest : undefined} className="scroll-mt-20 pt-6">
            <h2 className="rounded-lg border border-line bg-panel px-4 py-3 break-words">{turn.question}</h2>
            <div className="mt-4" aria-live="polite">
              {turn.response ? (
                <Answer response={turn.response} onAsk={ask} disabled={loading} />
              ) : turn.error ? (
                <div className="text-sm">
                  <p className="text-red-300">{turn.error}</p>
                  <button onClick={() => ask(turn.question)} disabled={loading} className="mt-2 cursor-pointer text-accent underline">
                    Try again
                  </button>
                </div>
              ) : (
                <p className="animate-pulse text-sm text-muted">Searching official sources…</p>
              )}
            </div>
          </article>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="sticky bottom-0 flex gap-2.5 border-t border-line bg-ink py-4"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={500}
          aria-label="Your question"
          placeholder="Ask about your visa, work or PR…"
          className="field min-w-0 flex-1"
        />
        <button
          disabled={loading || !input.trim()}
          className="cursor-pointer rounded-lg bg-accent-strong px-5 text-white disabled:cursor-default disabled:opacity-50"
        >
          Ask
        </button>
      </form>
    </>
  );
}

function Answer({ response, onAsk, disabled }: { response: AskResponse; onAsk: (q: string) => void; disabled: boolean }) {
  const category = response.category && CATEGORIES[response.category];
  return (
    <>
      {category && (
        <span className={`mb-3 inline-block rounded-full px-2.5 py-0.5 text-xs ${category.className}`}>
          {category.label}
        </span>
      )}
      <div className="leading-relaxed break-words whitespace-pre-wrap">{response.answer}</div>
      <Sources sources={response.sources} numbered />
      {response.followUps.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {response.followUps.map((q) => (
            <button
              key={q}
              onClick={() => onAsk(q)}
              disabled={disabled}
              className="cursor-pointer rounded-2xl border border-line px-3 py-1.5 text-left text-sm text-muted hover:border-accent hover:text-text disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
