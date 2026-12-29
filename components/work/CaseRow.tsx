"use client";
import { ParticleText } from "@/components/ParticleText";
import { useId, useState } from "react";
import { Placeholder } from "@/components/Placeholder";
import type { Project } from "@/content";
import { ProjectDialog } from "./ProjectDialog";

type Props = { project: Project; visual: React.ReactNode; demo: React.ReactNode; demoTitle: string };

/** Shared shell: custom row visual + dialog case file with a live demo. */
export function CaseRow({ project: p, visual, demo, demoTitle }: Props) {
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
          {p.metrics.map((m) => (
            <li key={m.label} className="bg-acid px-1.5 text-ink">{m.label}: {m.value}</li>
          ))}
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
      <div aria-hidden="true" className="md:col-span-5">{visual}</div>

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

          <h4 className="label mt-10">01 / {demoTitle}</h4>
          <div className="mt-3">{demo}</div>

          <h4 className="label mt-12">02 / What it covers</h4>
          <ul className="mt-3 grid gap-1 text-sm text-paper/80 sm:grid-cols-2">
            {p.features.map((f) => <li key={f}>— {f}</li>)}
          </ul>

          {p.metrics.length ? (
            <>
              <h4 className="label mt-12">03 / Reported results</h4>
              <dl className="mt-3 grid gap-px bg-graphite sm:grid-cols-3">
                {p.metrics.map((m) => (
                  <div key={m.label} className="bg-charcoal p-4">
                    <dt className="label">{m.label}</dt>
                    <dd className="mt-1 font-grotesk text-4xl font-black text-acid">{m.value}</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : null}

          <div className="mt-10">
            {p.github ? (
              <a href={p.github} target="_blank" rel="noreferrer"
                className="font-mono text-meta uppercase underline underline-offset-4 hover:text-acid">
                View on GitHub ↗
              </a>
            ) : (
              <Placeholder what="GitHub repository URL" hint="Not supplied. No link is guessed." />
            )}
          </div>
        </div>
      </ProjectDialog>
    </li>
  );
}