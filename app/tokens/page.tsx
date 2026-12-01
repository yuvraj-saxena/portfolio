import { Placeholder } from "@/components/Placeholder";
import {
  achievements, archive, categoryLabels, contactLinks, experience,
  profile, projects, skillChains, skillEdges, skillNodes,
} from "@/content";

export const metadata = { robots: { index: false, follow: false } };

const swatches = [
  { name: "ink", cls: "bg-ink", role: "Primary ground" },
  { name: "charcoal", cls: "bg-charcoal", role: "Primary surface" },
  { name: "graphite", cls: "bg-graphite", role: "Primary rule" },
  { name: "paper", cls: "bg-paper", role: "Primary text" },
  { name: "oxblood", cls: "bg-oxblood", role: "Secondary / main accent" },
  { name: "signal", cls: "bg-signal", role: "Accent: annotation" },
  { name: "acid", cls: "bg-acid", role: "Accent: highlight" },
  { name: "violet", cls: "bg-violet", role: "Rare: one per screen" },
];

export default function TokenShowcase() {
  return (
    <main id="main" className="mx-auto max-w-7xl px-gutter py-16">
      <p className="label">Phase 1 / Foundation / Token showcase (temporary page)</p>
      <h1 className="mt-4 font-grotesk text-mega font-black uppercase">
        Mind <span className="text-oxblood">under</span> construction
      </h1>
      <p className="mt-8 max-w-xl font-serif text-3xl italic">{profile.tagline}</p>

      <section aria-labelledby="palette" className="mt-24">
        <h2 id="palette" className="label mb-4">01 / Palette</h2>
        <ul className="grid grid-cols-2 gap-px bg-graphite sm:grid-cols-4">
          {swatches.map((s) => (
            <li key={s.name} className="bg-ink p-3">
              <div className={`${s.cls} h-24 border border-graphite`} />
              <p className="mt-2 font-mono text-meta uppercase">{s.name}</p>
              <p className="font-mono text-meta text-ash">{s.role}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="type" className="mt-24 grid gap-10 md:grid-cols-3">
        <h2 id="type" className="label md:col-span-3">02 / Three typographic voices</h2>
        <div>
          <p className="label">Grotesque / identity</p>
          <p className="mt-2 font-grotesk text-display font-black uppercase">Yuvraj Saxena</p>
        </div>
        <div>
          <p className="label">Serif / personal</p>
          <p className="mt-2 font-serif text-5xl italic leading-none">Why it works, where it breaks.</p>
        </div>
        <div>
          <p className="label">Mono / metadata</p>
          <p className="mt-2 font-mono text-sm text-acid">
            {"> status: unfinished"}<br />{"> build: 0.1.0"}<br />{"> cgpa: " + profile.cgpa}
          </p>
        </div>
      </section>

      <section aria-labelledby="inventory" className="mt-24">
        <h2 id="inventory" className="label mb-4">03 / Content layer inventory</h2>
        <dl className="grid grid-cols-2 gap-px bg-graphite sm:grid-cols-5">
          {[
            ["Projects", projects.length],
            ["Skill nodes", skillNodes.length],
            ["Skill edges", skillEdges.length],
            ["Archive slots", archive.length],
            ["Achievements", achievements.length],
          ].map(([k, v]) => (
            <div key={k} className="bg-ink p-4">
              <dt className="label">{k}</dt>
              <dd className="font-grotesk text-5xl font-black">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 font-mono text-meta text-ash">
          {experience.length} experience entry · {skillChains.length} skill chains · {contactLinks.length} contact links ·
          categories: {Object.values(categoryLabels).join(", ")}
        </p>
      </section>

      <section aria-labelledby="missing" className="mt-24">
        <h2 id="missing" className="label mb-4">04 / Missing data renders as a placeholder</h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {projects.map((p) => (
            <li key={p.id} className="border border-graphite bg-charcoal p-4">
              <p className="label">{p.index} / {p.category}</p>
              <h3 className="mt-1 font-grotesk text-xl font-bold">{p.title}</h3>
              <ul className="mt-2 flex flex-wrap gap-2 font-mono text-meta">
                {p.metrics.map((m) => (
                  <li key={m.label} className="bg-acid px-1.5 text-ink">{m.label}: {m.value}</li>
                ))}
              </ul>
              {p.github ? (
                <a className="mt-3 inline-block font-mono text-meta underline underline-offset-4 hover:text-acid" href={p.github} target="_blank" rel="noreferrer">
                  GitHub ↗
                </a>
              ) : (
                <Placeholder className="mt-3" what="GitHub repository URL" hint="Not supplied. No link is guessed." />
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
