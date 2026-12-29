
import { AlexanderHead } from "@/components/AlexanderHead";
import { DaVinciHead } from "@/components/DaVinciHead";
import { MarcusAureliusHead } from "@/components/MarcusAureliusHead";
import { JuliusCaesarHead } from "@/components/JuliusCaesarHead";
import { NapoleonHead } from "@/components/NapoleonHead";
import { archive } from "@/content";

const indent = [
  "md:ml-0",
  "md:ml-24",
  "md:ml-8",
  "md:ml-40",
  "md:ml-16",
];

const tag = [
  "bg-paper text-ink -rotate-1",
  "border border-paper rotate-1",
  "bg-signal text-ink rotate-2",
  "border border-ash -rotate-2",
];

export function Archive() {
  const influences = archive.filter((a) => a.kind === "influence");
  const interests = archive.filter((a) => a.kind === "interest");

  return (
    <div>

      {/* Five historical figures — monument composition */}
      <div className="relative mx-auto mt-20 grid max-w-6xl grid-cols-2 items-end gap-x-4 gap-y-12 md:grid-cols-6 md:gap-x-6 md:gap-y-4">
        <figure className="relative md:col-span-2 md:col-start-1">
          <AlexanderHead className="w-full" />
          <figcaption className="label mt-2 text-center">
            Alexander
          </figcaption>
        </figure>

        <figure className="relative md:col-span-2 md:col-start-3">
          <DaVinciHead className="w-full" />
          <figcaption className="label mt-2 text-center">
            Da Vinci
          </figcaption>
        </figure>

        <figure className="relative md:col-span-2 md:col-start-5">
          <MarcusAureliusHead className="w-full" />
          <figcaption className="label mt-2 text-center">
            Marcus Aurelius
          </figcaption>
        </figure>

        <figure className="relative md:col-span-2 md:col-start-2">
          <JuliusCaesarHead className="w-full" />
          <figcaption className="label mt-2 text-center">
            Julius Caesar
          </figcaption>
        </figure>

        <figure className="relative col-span-2 mx-auto w-full max-w-[75%] md:col-span-2 md:col-start-4 md:max-w-none">
          <NapoleonHead className="w-full" />
          <figcaption className="label mt-2 text-center">
            Napoleon
          </figcaption>
        </figure>
      </div>

      <h3 className="label reveal mt-20">Interests</h3>

      <ul className="reveal mt-4 flex flex-wrap gap-3">
        {interests.map((a, i) => (
          <li
            key={a.id}
            className={`px-3 py-2 font-mono text-sm uppercase ${tag[i % tag.length]}`}
          >
            {a.title}
          </li>
        ))}
      </ul>
    </div>
  );
}
