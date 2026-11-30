import { Nav } from "@/components/Nav";
import { Opening } from "@/components/Opening";
import { Placeholder } from "@/components/Placeholder";
import { SectionShell } from "@/components/SectionShell";
import {
  achievements, archive, categoryLabels, contact, contactLinks, experience,
  profile, projects, skillChains, skillNodes,
} from "@/content";

const skillCategories = (Object.keys(categoryLabels) as (keyof typeof categoryLabels)[]).filter(
  (c) => c !== "concept",
);

export default function Home() {
  const ecell = experience[0];
  return (
    <>
      <Nav />
      <main id="main" className="pb-14 md:pb-0 md:pt-12">
        <Opening />

        <SectionShell id="person" index="01" kicker="Who is building this" title="The Person">
          <div className="grid gap-12 md:grid-cols-12">
            <div className="reveal md:col-span-7">
              <p className="font-serif text-[clamp(1.75rem,3.2vw,2.75rem)] italic leading-tight">{profile.about[0]}</p>
              <div className="mt-8 space-y-4 text-lg text-paper/80">
                {profile.about.slice(1).map((p) => <p key={p}>{p}</p>)}
              </div>
            </div>
            <aside className="reveal md:col-span-4 md:col-start-9">
              <dl className="space-y-3 border-l border-graphite pl-4 font-mono text-meta uppercase">
                {[
                  ["Degree", profile.degree],
                  ["University", profile.university],
                  ["Graduation", String(profile.graduation)],
                  ["CGPA", profile.cgpa],
                  ["Latest SGPA", profile.latestSgpa],
                  ["Location", profile.location],
                ].map(([k, v]) => (
                  <div key={k}><dt className="text-ash">{k}</dt><dd>{v}</dd></div>
                ))}
              </dl>
              <h3 className="label mt-10">Leadership &amp; achievements</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {achievements.map((a) => (
                  <li key={a.id}>
                    <span className="font-mono text-meta uppercase text-signal">{a.group}</span>{" "}
                    {a.title}{a.detail ? <span className="text-ash"> — {a.detail}</span> : null}
                  </li>
                ))}
              </ul>
            </aside>
          </div>
          <Placeholder className="reveal mt-12" what="Phase 5" hint="Full editorial treatment of this section is still to come." />
        </SectionShell>

        <SectionShell id="work" index="02" kicker="Experience and projects" title="The Work">
          <article className="reveal border border-graphite bg-charcoal p-6">
            <p className="label">Experience / {ecell.period}</p>
            <h3 className="mt-1 font-grotesk text-2xl font-bold">{ecell.org} — {ecell.role}</h3>
            <p className="mt-3 max-w-3xl text-paper/80">{ecell.summary}</p>
            <ul className="mt-4 grid gap-1 text-sm text-paper/80 md:grid-cols-2">
              {ecell.work.map((w) => <li key={w}>— {w}</li>)}
            </ul>
            <p className="mt-4 font-mono text-meta uppercase text-ash">{ecell.stack.join(" · ")}</p>
          </article>

          <ol className="mt-10 divide-y divide-graphite border-y border-graphite">
            {projects.map((p) => (
              <li key={p.id} className="reveal grid gap-4 py-6 md:grid-cols-12">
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
            ))}
          </ol>
          <Placeholder className="reveal mt-8" what="Phase 3" hint="Each project's custom visual treatment and detail view is still to come." />
        </SectionShell>

        <SectionShell id="machinery" index="03" kicker="How it's wired" title="The Machinery">
          <div className="grid gap-px bg-graphite sm:grid-cols-2 lg:grid-cols-4">
            {skillCategories.map((c) => (
              <div key={c} className="reveal bg-ink p-4">
                <h3 className="label text-signal">{categoryLabels[c]}</h3>
                <p className="mt-2 text-sm text-paper/80">
                  {skillNodes.filter((n) => n.category === c).map((n) => n.label).join(", ")}
                </p>
              </div>
            ))}
          </div>
          <h3 className="label reveal mt-10">Dependency chains</h3>
          <ul className="mt-3 space-y-2 font-mono text-sm">
            {skillChains.map((c) => (
              <li key={c.id} className="reveal">
                <span className="text-ash">{c.label}: </span>
                {c.path.join(" → ")}
              </li>
            ))}
          </ul>
          <Placeholder className="reveal mt-8" what="Phase 4" hint="The explorable graph version of this map is still to come." />
        </SectionShell>

        <SectionShell id="archive" index="04" kicker="Beyond the code" title="The Archive">
          <div className="grid gap-10 md:grid-cols-2">
            <div className="reveal">
              <h3 className="label">Influences</h3>
              <ul className="mt-3 font-serif text-3xl italic leading-snug">
                {archive.filter((a) => a.kind === "influence").map((a) => <li key={a.id}>{a.title}</li>)}
              </ul>
            </div>
            <div className="reveal">
              <h3 className="label">Interests</h3>
              <ul className="mt-3 space-y-1 font-mono text-sm uppercase">
                {archive.filter((a) => a.kind === "interest").map((a) => <li key={a.id}>{a.title}</li>)}
              </ul>
            </div>
          </div>
          <Placeholder className="reveal mt-10" what="Future entries ×4" hint="Writing slots held open for real essays and notes. Nothing is invented here." />
        </SectionShell>

        <SectionShell id="contact" index="05" kicker="Open channel" title="The Contact">
          <p className="reveal max-w-3xl font-grotesk text-display font-black uppercase">{contact.headline}</p>
          <p className="reveal mt-6 max-w-xl text-lg text-paper/80">{contact.copy}</p>
          <ul className="mt-10 divide-y divide-graphite border-y border-graphite">
            {contactLinks.map((l) => (
              <li key={l.id} className="reveal">
                <a
                  href={l.href}
                  {...(l.id === "email" ? {} : { target: "_blank", rel: "noreferrer" })}
                  className="group flex items-baseline justify-between gap-4 py-4 hover:text-acid"
                >
                  <span className="label group-hover:text-acid">{l.label}</span>
                  <span className="break-all font-mono text-sm md:text-lg">{l.display} ↗</span>
                </a>
              </li>
            ))}
          </ul>
        </SectionShell>

        <footer className="mx-auto max-w-7xl px-gutter py-8 font-mono text-meta uppercase text-ash">
          © {new Date().getFullYear()} {profile.name} · Unfinished by design
        </footer>
      </main>
    </>
  );
}