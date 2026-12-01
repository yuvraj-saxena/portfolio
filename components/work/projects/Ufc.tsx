"use client";
import { useState } from "react";

const AXES = ["Striking output", "Striking defence", "Takedown offence", "Takedown defence", "Submission threat"];
// Hypothetical archetypes, not real fighters or real data.
const PRESETS = {
  Striker: [85, 70, 30, 60, 20],
  Grappler: [45, 50, 85, 55, 80],
  Balanced: [65, 65, 60, 65, 55],
} as const;
type Preset = keyof typeof PRESETS;
const names = Object.keys(PRESETS) as Preset[];

export function UfcVisual() {
  const rows = [[85, 45], [70, 50], [30, 85]];
  return (
    <div className="space-y-3">
      {rows.map(([a, b], i) => (
        <div key={i} className="flex items-center gap-1">
          <div className="flex flex-1 justify-end">
            <span className="redact-bar h-3 bg-paper" style={{ width: `${a}%`, transformOrigin: "right", animationDelay: `${i * 150}ms` }} />
          </div>
          <span className="h-5 w-px bg-ash" />
          <div className="flex-1">
            <span className="redact-bar block h-3 bg-signal" style={{ width: `${b}%`, animationDelay: `${i * 150}ms` }} />
          </div>
        </div>
      ))}
      <p className="flex justify-between font-mono text-meta uppercase text-ash"><span>Fighter A</span><span>Fighter B</span></p>
    </div>
  );
}

export function UfcDemo() {
  const [a, setA] = useState<Preset>("Striker");
  const [b, setB] = useState<Preset>("Grappler");
  const va = PRESETS[a], vb = PRESETS[b];
  const aLead = va.filter((v, i) => v > vb[i]).length;
  const bLead = vb.filter((v, i) => v > va[i]).length;

  const picker = (label: string, cur: Preset, set: (p: Preset) => void) => (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2 font-mono text-meta uppercase">
      <span className="text-ash">{label}</span>
      {names.map((n) => (
        <button key={n} type="button" aria-pressed={cur === n} onClick={() => set(n)}
          className={`border px-2 py-1 ${cur === n ? "border-acid bg-acid text-ink" : "border-ash hover:border-acid hover:text-acid"}`}>
          {n}
        </button>
      ))}
    </div>
  );

  return (
    <div>
      <p className="font-mono text-meta uppercase text-signal">Illustrative archetypes · invented numbers · no prediction shown</p>
      <div className="mt-3 flex flex-col gap-2">{picker("Fighter A", a, setA)}{picker("Fighter B", b, setB)}</div>
      <ul className="mt-5 space-y-3">
        {AXES.map((ax, i) => (
          <li key={ax}>
            <p className="text-center font-mono text-meta uppercase text-ash">{ax}</p>
            <div className="mt-1 flex items-center gap-1">
              <div className="flex flex-1 justify-end">
                <span className={`h-4 transition-all duration-500 ${va[i] > vb[i] ? "bg-acid" : "bg-paper/40"}`} style={{ width: `${va[i]}%` }} />
              </div>
              <span className="h-6 w-px bg-ash" />
              <div className="flex-1">
                <span className={`block h-4 transition-all duration-500 ${vb[i] > va[i] ? "bg-acid" : "bg-paper/40"}`} style={{ width: `${vb[i]}%` }} />
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="mt-4 font-mono text-sm">
        Matchup profile: A leads {aLead} {aLead === 1 ? "area" : "areas"}, B leads {bLead}, {AXES.length - aLead - bLead} even.
      </p>
    </div>
  );
}