
import { AlexanderHead } from "@/components/AlexanderHead";
import { DaVinciHead } from "@/components/DaVinciHead";
import { MarcusAureliusHead } from "@/components/MarcusAureliusHead";
import { JuliusCaesarHead } from "@/components/JuliusCaesarHead";
import { NapoleonHead } from "@/components/NapoleonHead";
import { archive } from "@/content";

const tag = [
  "bg-paper text-ink -rotate-1",
  "border border-paper rotate-1",
  "bg-signal text-ink rotate-2",
  "border border-ash -rotate-2",
];

export function Archive() {
  const interests = archive.filter((a) => a.kind === "interest");

  return (
    <div>
      {/* Five heads — Mount Rushmore-inspired horizontal composition */}
      <section
        aria-label="Historical influences"
        className="relative mx-auto mt-12 max-w-6xl"
      >
        <div className="overflow-x-auto pb-4">
          <div className="mx-auto flex w-[900px] items-end gap-0 md:w-full">

            {/* Alexander */}
            <figure className="reveal relative w-1/5 shrink-0 -translate-y-1">
              <AlexanderHead className="w-full" />
              <figcaption className="mt-1 text-center font-mono text-[10px] uppercase tracking-wider text-ash">
                Alexander
              </figcaption>
            </figure>

            {/* Da Vinci */}
            <figure className="reveal relative z-10 w-1/5 shrink-0 translate-y-2 scale-[1.04]">
              <DaVinciHead className="w-full" />
              <figcaption className="mt-1 text-center font-mono text-[10px] uppercase tracking-wider text-ash">
                Da Vinci
              </figcaption>
            </figure>

            {/* Marcus Aurelius */}
            <figure className="reveal relative z-20 w-1/5 shrink-0 -translate-y-3 scale-[1.08]">
              <MarcusAureliusHead className="w-full" />
              <figcaption className="mt-1 text-center font-mono text-[10px] uppercase tracking-wider text-ash">
                Marcus Aurelius
              </figcaption>
            </figure>

            {/* Julius Caesar */}
            <figure className="reveal relative z-10 w-1/5 shrink-0 translate-y-1 scale-[1.04]">
              <JuliusCaesarHead className="w-full" />
              <figcaption className="mt-1 text-center font-mono text-[10px] uppercase tracking-wider text-ash">
                Julius Caesar
              </figcaption>
            </figure>

            {/* Napoleon */}
            <figure className="reveal relative w-1/5 shrink-0 -translate-y-2">
              <NapoleonHead className="w-full" />
              <figcaption className="mt-1 text-center font-mono text-[10px] uppercase tracking-wider text-ash">
                Napoleon
              </figcaption>
            </figure>

          </div>
        </div>
      </section>

      {/* Interests */}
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
