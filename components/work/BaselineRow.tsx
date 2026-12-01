import { Placeholder } from "@/components/Placeholder";
import type { Project } from "@/content";

/** Simple row used until a project gets its own treatment. */
export function BaselineRow({ project: p }: { project: Project }) {
  return (
      <li id={`project-${p.id}`} className="reveal grid scroll-mt-16 gap-4 py-6 md:grid-cols-12">
      <p className="font-grotesk text-5xl font-black text-oxblood md:col-span-1">{p.index}</p>
      <div className="md:col-span-6">
        <h3 className="font-grotesk text-2xl font-bold">{p.title}</h3>
        <p className="label mt-1">{p.category}</p>
        <p className="mt-3 text-paper/80">{p.summary}</p>
        <p className="mt-3 font-mono text-meta uppercase text-ash">{p.features.join(" · ")}</p>
      </div>
      <div className="md:col-span-5">
        <ul className="flex flex-wrap gap-2 font-mono text-meta uppercase">
          {p.stack.map((s) => <li key={s} className="border border-ash px-1.5">{s}</li>)}
          {p.metrics.map((m) => (
            <li key={m.label} className="bg-acid px-1.5 text-ink">{m.label}: {m.value}</li>
          ))}
          {p.evaluatedWith ? (
            <li className="border border-dashed border-ash px-1.5 text-ash">Evaluated with {p.evaluatedWith.join(", ")}</li>
          ) : null}
        </ul>
        {p.github ? (
          <a className="mt-4 inline-block font-mono text-meta uppercase underline underline-offset-4 hover:text-acid" href={p.github} target="_blank" rel="noreferrer">
            GitHub ↗
          </a>
        ) : (
          <Placeholder className="mt-4" what="GitHub repository URL" hint="Not supplied." />
        )}
      </div>
    </li>
  );
}