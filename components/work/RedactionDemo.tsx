"use client";
import { useEffect, useState } from "react";
import { demoEntities, demoSegments } from "@/content/glossapiDemo";
import { EntityGraph } from "./EntityGraph";
import { entityStyle } from "./entityStyle";

const ids = demoEntities.map((e) => e.id);
const types = Array.from(new Set(demoEntities.map((e) => e.type)));

export function RedactionDemo() {
  const [masked, setMasked] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  // "Mask all" masks one entity at a time.
  useEffect(() => {
    if (!running) return;
    const next = ids.find((id) => !masked.includes(id));
    if (!next) { setRunning(false); return; }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => setMasked((m) => [...m, next]), reduce ? 0 : 220);
    return () => window.clearTimeout(t);
  }, [running, masked]);

  const toggle = (id: string) => {
    setRunning(false);
    setMasked((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  };
  const allMasked = masked.length === ids.length;

  return (
    <div className="grid gap-6 md:grid-cols-5">
      <div className="md:col-span-3">
        <p className="font-mono text-meta uppercase text-signal">
          Illustrative sample · synthetic text · not project output
        </p>
        <div className="mt-2 bg-paper p-5 font-mono text-sm leading-loose text-ink md:text-base">
          {demoSegments.map((seg, i) => {
            if (typeof seg === "string") return <span key={i}>{seg}</span>;
            const s = entityStyle[seg.type];
            const isMasked = masked.includes(seg.id);
            return (
              <button
                key={seg.id}
                type="button"
                aria-pressed={isMasked}
                onClick={() => toggle(seg.id)}
                onMouseEnter={() => setActive(seg.id)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(seg.id)}
                onBlur={() => setActive(null)}
                className={`inline px-1 text-left transition-colors focus-visible:outline-ink ${
                  isMasked ? s.mask : s.hl
                } ${active === seg.id ? "outline outline-2 outline-ink" : ""}`}
              >
                {isMasked ? `[${seg.type}]` : seg.text}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 font-mono text-meta uppercase">
          <button
            type="button"
            disabled={running || allMasked}
            onClick={() => setRunning(true)}
            className="border border-paper px-3 py-2 hover:bg-acid hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-paper"
          >
            Mask all
          </button>
          <button
            type="button"
            disabled={!running && masked.length === 0}
            onClick={() => { setRunning(false); setMasked([]); }}
            className="border border-ash px-3 py-2 hover:border-acid hover:text-acid disabled:opacity-40"
          >
            Reset
          </button>
          <span aria-live="polite" className="text-ash">
            {masked.length} / {ids.length} entities masked
          </span>
        </div>
        <p className="mt-2 font-mono text-meta text-ash">Tap any highlighted entity to mask it individually.</p>

        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 font-mono text-meta uppercase">
          {types.map((t) => (
            <li key={t} className="flex items-center gap-2">
              <span aria-hidden="true" className={`block size-2.5 ${entityStyle[t].dot}`} />
              {t}
            </li>
          ))}
        </ul>
      </div>

      <div className="md:col-span-2">
        <p className="label">Entity graph (illustrative)</p>
        <div className="mt-2 border border-graphite bg-charcoal p-2">
          <EntityGraph active={active} masked={masked} onActive={setActive} />
        </div>
      </div>
    </div>
  );
}