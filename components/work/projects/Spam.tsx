"use client";
import { useMemo, useState } from "react";

const STOP = new Set("the a an is are to and of in for on you your it this that with at be we our as or".split(" "));
const SAMPLE = "WINNER!! Claim your FREE prize now: click http://example.com/win to get $1000 today";

function run(text: string) {
  const lower = text.toLowerCase();
  const clean = lower.replace(/https?:\/\/\S+/g, " ").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const tokens = clean ? clean.split(" ") : [];
  const kept = tokens.filter((t) => !STOP.has(t));
  const counts = new Map<string, number>();
  kept.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1));
  const features = Array.from(counts.entries()).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
  return { lower, clean, tokens, kept, features };
}

export function SpamVisual() {
  const stages = ["Text", "Tokens", "Features", "Model"];
  return (
    <div className="flex flex-wrap items-center gap-2 font-mono text-meta uppercase">
      {stages.map((s, i) => (
        <span key={s} className="flex items-center gap-2">
          <span className="redact-bar border border-paper px-2 py-3" style={{ animationDelay: `${i * 180}ms` }}>{s}</span>
          {i < stages.length - 1 ? <span aria-hidden="true" className="text-signal">→</span> : null}
        </span>
      ))}
    </div>
  );
}

export function SpamDemo({ metrics }: { metrics?: { label: string; value: string }[] }) {
  const [text, setText] = useState(SAMPLE);
  const r = useMemo(() => run(text), [text]);
  const chips = (a: string[]) => (
    <ul className="mt-1 flex flex-wrap gap-1 font-mono text-xs">
      {a.length ? a.map((t, i) => <li key={t + i} className="border border-ash px-1.5">{t}</li>) : <li className="text-ash">(empty)</li>}
    </ul>
  );
  const stage = "border-t border-graphite pt-3";
  return (
    <div>
      <p className="font-mono text-meta uppercase text-signal">Stages 1–5 run live on your text · illustrative, not the project’s exact steps</p>
      <label htmlFor="spam-input" className="label mt-3 block">Type or paste any text</label>
      <textarea id="spam-input" value={text} maxLength={300} rows={3} onChange={(e) => setText(e.target.value)}
        className="mt-1 w-full border border-ash bg-charcoal p-3 font-mono text-sm text-paper" />
      <div className="mt-4 space-y-3">
        <div className={stage}><p className="label">01 / Lowercase</p><p className="mt-1 break-words font-mono text-xs">{r.lower}</p></div>
        <div className={stage}><p className="label">02 / Strip URLs and punctuation</p><p className="mt-1 break-words font-mono text-xs">{r.clean || "(empty)"}</p></div>
        <div className={stage}><p className="label">03 / Tokenise ({r.tokens.length})</p>{chips(r.tokens)}</div>
        <div className={stage}><p className="label">04 / Remove stop words ({r.kept.length})</p>{chips(r.kept)}</div>
        <div className={stage}><p className="label">05 / Feature extraction: term counts</p>{chips(r.features.map(([t, n]) => `${t} ×${n}`))}</div>
        <div className={stage}>
          <p className="label">06 / Model training and evaluation</p>
          <p className="mt-1 font-mono text-meta text-ash">Not simulated here. No prediction is made on your text.</p>
          {metrics?.length ? (
            <ul className="mt-2 flex flex-wrap gap-2 font-mono text-meta uppercase">
              {metrics.map((m) => <li key={m.label} className="bg-acid px-1.5 text-ink">{m.label}: {m.value}</li>)}
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  );
}