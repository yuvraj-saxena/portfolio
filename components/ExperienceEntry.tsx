import { ParticleText } from "@/components/ParticleText";
import { experience } from "@/content";

// From the supplied figures: 1.9 MB to 275 KB.
const BEFORE_KB = 1900;
const AFTER_KB = 275;

export function ExperienceEntry() {
  const e = experience[0];
  return (
    <article className="reveal grid gap-8 border border-graphite bg-charcoal p-6 md:grid-cols-12 md:p-8">
      <div className="md:col-span-7">
        <p className="label">Experience / {e.period}</p>
        <ParticleText as="h3" text={e.org} className="mt-2 font-grotesk text-3xl font-black uppercase md:text-5xl" />
        <p className="mt-1 font-mono text-meta uppercase text-signal">{e.role}</p>
        <p className="mt-4 max-w-2xl text-paper/80">{e.summary}</p>
        <ol className="mt-6 space-y-2 text-sm text-paper/80">
          {e.work.map((w, i) => (
            <li key={w} className="flex gap-3">
              <span className="font-mono text-meta text-signal">{String(i + 1).padStart(2, "0")}</span>
              <span>{w}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="md:col-span-5">
        <p className="label">3D model size</p>
        <div className="mt-3 space-y-3 font-mono text-meta uppercase">
          <div>
            <p>Before · 1.9 MB</p>
            <div className="mt-1 h-4 w-full bg-ash" />
          </div>
          <div>
            <p>After · 275 KB</p>
            <div
              className="redact-bar mt-1 h-4 bg-acid"
              style={{ width: `${((AFTER_KB / BEFORE_KB) * 100).toFixed(1)}%` }}
            />
          </div>
          <p className="text-acid">{e.metrics[0].value}</p>
        </div>
        <p className="label mt-8">Stack</p>
        <ul className="mt-2 flex flex-wrap gap-2 font-mono text-meta uppercase">
          {e.stack.map((s) => <li key={s} className="border border-ash px-1.5">{s}</li>)}
        </ul>
      </div>
    </article>
  );
}