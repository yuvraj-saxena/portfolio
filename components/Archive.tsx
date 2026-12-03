import { Placeholder } from "@/components/Placeholder";
import { archive } from "@/content";
import { AlexanderHead } from "@/components/AlexanderHead";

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
      <figure className="reveal mb-20">
        <AlexanderHead />
        <figcaption className="mx-auto mt-4 max-w-xl text-center font-mono text-meta text-ash">
          “Alexander the Great” by{" "}
          <a className="underline underline-offset-4 hover:text-acid" href="https://sketchfab.com/micropasts" target="_blank" rel="noreferrer">MicroPasts</a>
          ,{" "}
          <a className="underline underline-offset-4 hover:text-acid" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>
          , via{" "}
          <a className="underline underline-offset-4 hover:text-acid" href="https://sketchfab.com/3d-models/alexander-the-great-1750a0cb994c4ff28f6f0a1981485dec" target="_blank" rel="noreferrer">Sketchfab</a>
          . Cropped, resized and re-rendered for this site.
        </figcaption>
      </figure>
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
    </div>
  );
}