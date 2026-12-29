"use client";
import { ParticleText } from "@/components/ParticleText";
import { useId, useState } from "react";
import { Placeholder } from "@/components/Placeholder";
import type { Project } from "@/content";
import { ProjectDialog } from "./ProjectDialog";
import { RedactionDemo } from "./RedactionDemo";

type Chunk = { w: number; tag?: string };
const strip: Chunk[][] = [
  [{ w: 44 }, { w: 76, tag: "PERSON" }, { w: 30 }, { w: 52 }],
  [{ w: 60 }, { w: 36 }, { w: 96, tag: "EMAIL" }],
  [{ w: 28 }, { w: 92, tag: "ORG" }, { w: 40 }, { w: 24 }],
  [{ w: 50 }, { w: 84, tag: "PHONE" }, { w: 34 }],
];

const layers = [
  { name: "Regex", note: "Rule-based pattern matching." },
  { name: "GLiNER", note: "Zero-shot entity extraction model." },
  { name: "Transformer NER", note: "Transformer-based Named Entity Recognition." },
];

export function GlossApiRow({ project: p }: { project: Project }) {
  const [open, setOpen] = useState(false);
  const titleId = useId();

  return (
      <li id={`project-${p.id}`} className="reveal grid scroll-mt-16 gap-6 py-10 md:grid-cols-12">
      <p className="font-grotesk text-7xl font-black text-oxblood md:col-span-1">{p.index}</p>

      <div className="md:col-span-6">
        <ParticleText as="h3" text={p.title} className="font-grotesk text-3xl font-black uppercase md:text-4xl" />
        <p className="label mt-1">{p.category}</p>
        <p className="mt-4 text-paper/80">{p.summary}</p>
        <ul className="mt-4 flex flex-wrap gap-2 font-mono text-meta uppercase">
          {p.stack.map((s) => <li key={s} className="border border-ash px-1.5">{s}</li>)}
        </ul>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="mt-6 inline-flex items-center gap-2 border border-paper px-4 py-2 font-mono text-meta uppercase hover:bg-acid hover:text-ink"
        >
          Open case file →
        </button>
      </div>

      <div aria-hidden="true" className="space-y-3 md:col-span-5">
        {strip.map((line, i) => (
          <div key={i} className="flex flex-wrap items-center gap-1.5">
            {line.map((c, j) =>
              c.tag ? (
                <span
                  key={j}
                  style={{ width: c.w, animationDelay: `${(i * 3 + j) * 120}ms` }}
                  className="redact-bar flex h-4 items-center justify-center bg-oxblood font-mono text-[9px] text-bone"
                >
                  {c.tag}
                </span>
              ) : (
                <span key={j} style={{ width: c.w }} className="h-2.5 bg-paper/20" />
              ),
            )}
          </div>
        ))}
      </div>

      <ProjectDialog open={open} onClose={() => setOpen(false)} titleId={titleId}>
        <div className="p-5 md:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="label">{p.index} / {p.category}</p>
              <ParticleText as="h3" id={titleId} text={p.title} className="mt-1 font-grotesk text-3xl font-black uppercase md:text-5xl" />
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="shrink-0 border border-ash px-3 py-2 font-mono text-meta uppercase hover:border-acid hover:text-acid"
            >
              Close ✕
            </button>
          </div>
          <p className="mt-4 max-w-2xl text-paper/80">{p.summary}</p>

          <h4 className="label mt-10">01 / Live demo: what masking looks like</h4>
          <div className="mt-3"><RedactionDemo /></div>

          <h4 className="label mt-12">02 / Detection layers</h4>
          <p className="mt-2 font-mono text-meta text-ash">A hybrid pipeline combining three approaches.</p>
          <ul className="mt-3 grid gap-px bg-graphite md:grid-cols-3">
            {layers.map((l) => (
              <li key={l.name} className="bg-charcoal p-4">
                <p className="font-grotesk text-xl font-bold">{l.name}</p>
                <p className="mt-1 text-sm text-paper/70">{l.note}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 font-mono text-meta uppercase text-signal">↓ Sensitive information masking</p>

          <h4 className="label mt-12">03 / What it detects</h4>
          <ul className="mt-3 grid gap-1 text-sm text-paper/80 sm:grid-cols-2">
            {p.features.map((f) => <li key={f}>— {f}</li>)}
          </ul>

          <h4 className="label mt-12">04 / Evaluation</h4>
          <ul className="mt-3 flex flex-wrap gap-2 font-mono text-meta uppercase">
            {p.evaluatedWith?.map((m) => <li key={m} className="border border-ash px-1.5">{m}</li>)}
          </ul>
          <Placeholder className="mt-3" what="Evaluation scores" hint="Not supplied. No numbers are shown." />

          {p.github ? (
            <a
              href={p.github}
              target="_blank"
              rel="noreferrer"
              className="mt-10 inline-block font-mono text-meta uppercase underline underline-offset-4 hover:text-acid"
            >
              View on GitHub ↗
            </a>
          ) : null}
        </div>
      </ProjectDialog>
    </li>
  );
}