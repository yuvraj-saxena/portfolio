import { achievements, profile } from "@/content";

const notes = [
  "↳ Reliable TCP file transfer, in C",
  "↳ GlossAPI: GLiNER and transformer NER",
  "↳ KIIT E-Cell PCR page, in WebGL",
];
const tilt = ["-1.5deg", "1deg", "-0.5deg"];
const groups = ["leadership", "hackathon", "certification", "programme"] as const;

export function Person() {
  const facts: [string, string][] = [
    ["Degree", profile.degree],
    ["University", profile.university],
    ["Graduation", String(profile.graduation)],
    ["CGPA", profile.cgpa],
    ["Latest SGPA", profile.latestSgpa],
    ["Location", profile.location],
  ];
  return (
    <div className="grid gap-12 md:grid-cols-12">
      <div className="reveal md:col-span-8">
        <p className="font-serif text-[clamp(2rem,4.6vw,4rem)] italic leading-[1.05]">{profile.about[0]}</p>
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          <p className="text-lg text-paper/80">{profile.about[1]}</p>
          <p className="text-lg text-paper/80">{profile.about[2]}</p>
        </div>
        <ul aria-label="Margin notes" className="mt-4 space-y-1 font-serif text-xl italic text-signal md:ml-[50%]">
          {notes.map((n, i) => (
            <li key={n} className="w-fit" style={{ rotate: tilt[i] }}>{n}</li>
          ))}
        </ul>
        <p className="mt-10 max-w-2xl border-l-2 border-oxblood pl-4 font-serif text-2xl italic">{profile.about[3]}</p>
      </div>

      <aside className="reveal md:col-span-4">
        <dl className="space-y-3 border-l border-graphite pl-4 font-mono text-meta uppercase">
          {facts.map(([k, v]) => (
            <div key={k}><dt className="text-ash">{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
        <div className="mt-10 space-y-4">
          {groups.map((g) => (
            <section key={g}>
              <h3 className="label text-signal">{g}</h3>
              <ul className="mt-1 space-y-1 text-sm">
                {achievements.filter((a) => a.group === g).map((a) => (
                  <li key={a.id}>
                    {a.title}
                    {a.detail ? <span className="block font-mono text-meta uppercase text-ash">{a.detail}</span> : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </aside>
    </div>
  );
}