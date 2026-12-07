import { Archive } from "@/components/Archive";
import { Contact } from "@/components/Contact";
import { ExperienceEntry } from "@/components/ExperienceEntry";
import { SkillExplorer } from "@/components/machinery/SkillExplorer";
import { Nav } from "@/components/Nav";
import { Opening } from "@/components/Opening";
import { Person } from "@/components/Person";
import { SectionShell } from "@/components/SectionShell";
import { ProjectList } from "@/components/work/ProjectList";
import { modelCredits as credits, profile } from "@/content";
import { Console } from "@/components/Console";
import { KeyHints } from "@/components/KeyHints";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function Home() {
  return (
    <>
      <Nav />
      <Console />
      <KeyHints />
      <ThemeToggle className="fixed bottom-28 right-3 z-40 border border-phosphor/60 bg-ink px-3 py-2 font-mono text-meta uppercase text-phosphor md:hidden" />
      <main id="main" className="pb-14 md:pb-8 md:pt-12"> 
        <Opening />

        <SectionShell id="person" index="01" kicker="Who is building this" title="The Person">
          <Person />
        </SectionShell>

        <SectionShell id="work" index="02" kicker="Experience and projects" title="The Work">
          <ExperienceEntry />
          <ProjectList />
        </SectionShell>

        <SectionShell id="machinery" index="03" kicker="How it's wired" title="The Machinery">
          <div className="reveal">
            <SkillExplorer />
          </div>
        </SectionShell>

        <SectionShell id="archive" index="04" kicker="Beyond the code" title="The Archive">
          <Archive />
        </SectionShell>

        <SectionShell id="contact" index="05" kicker="Open channel" title="The Contact">
          <Contact />
        </SectionShell>

        <footer className="mx-auto max-w-7xl px-gutter py-8 font-mono text-meta uppercase text-ash">
          <p>© {new Date().getFullYear()} {profile.name} · Unfinished by design</p>
          <p className="mt-2 normal-case text-ash/70">
            {credits.map((c, i) => (
              <span key={c.title}>
                {i > 0 ? " · " : ""}
                &ldquo;{c.title}&rdquo; by{" "}
                <a href={c.authorUrl} className="underline hover:text-acid">{c.author}</a>, licensed{" "}
                <a href={c.licenseUrl} className="underline hover:text-acid">{c.license}</a>
                {c.changes ? ` — ${c.changes}` : ""}
              </span>
            ))}
          </p>
        </footer>
      </main>
    </>
  );
}