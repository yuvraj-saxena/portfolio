import { Placeholder } from "@/components/Placeholder";
import { archive } from "@/content";

const indent = ["md:ml-0", "md:ml-24", "md:ml-8", "md:ml-40", "md:ml-16"];
const tag = [
  "bg-paper text-ink -rotate-1",
  "border border-paper rotate-1",
  "bg-signal text-ink rotate-2",
  "border border-ash -rotate-2",
];

export function Archive() {
  const influences = archive.filter((a) => a.kind === "influence");
  const interests = archive.filter((a) => a.kind === "interest");
  const future = archive.filter((a) => a.kind === "future-entry");
  return (
    <div>
      <h3 className="label reveal">Influences</h3>
      <ul className="mt-4">
        {influences.map((a, i) => (
          <li key={a.id} className={`reveal flex flex-wrap items-baseline gap-x-4 border-b border-graphite py-2 ${indent[i % indent.length]}`}>
            <span className="font-serif text-[clamp(2rem,6vw,4.5rem)] italic leading-none hover:text-acid">{a.title}</span>
            <span className="font-mono text-meta uppercase text-ash">{a.theme}</span>
          </li>
        ))}
      </ul>

      <h3 className="label reveal mt-14">Interests</h3>
      <ul className="reveal mt-4 flex flex-wrap gap-3">
        {interests.map((a, i) => (
          <li key={a.id} className={`px-3 py-2 font-mono text-sm uppercase ${tag[i % tag.length]}`}>{a.title}</li>
        ))}
      </ul>

      <h3 className="label reveal mt-14">Future entries</h3>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {future.map((a) => (
          <li key={a.id} className="reveal">
            <Placeholder what={`${a.title} · ${a.theme}`} hint={`${a.note}. Nothing is invented here.`} />
          </li>
        ))}
      </ul>
    </div>
  );
}