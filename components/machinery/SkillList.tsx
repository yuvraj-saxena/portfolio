"use client";
import { categoryLabels, skillNodes } from "@/content";
import {
  categories, chains, hubId, resolveFocus, type Focus,
} from "@/lib/skillIndex";

type Props = { selected: Focus; onSelect: (f: Focus) => void };

const same = (a: Focus, b: Focus) => !!a && !!b && a.kind === b.kind && a.id === b.id;

/** Full keyboard-navigable equivalent of the map. Selection is shared with it. */
export function SkillList({ selected, onSelect }: Props) {
  const resolved = resolveFocus(selected);
  const on = resolved.nodes.size > 0;
  const toggle = (f: Focus) => onSelect(same(selected, f) ? null : f);

  const nodeClass = (id: string) => {
    const isSel = selected?.kind === "node" && selected.id === id;
    if (isSel) return "bg-acid text-ink";
    if (on && resolved.nodes.has(id)) return "text-signal underline underline-offset-4";
    if (on) return "text-paper/55 hover:text-paper";
    return "text-paper/80 hover:text-acid";
  };

  return (
    <div>
      <div className="grid gap-px bg-graphite sm:grid-cols-2 lg:grid-cols-4">
        {categories.map((c) => {
          const members = skillNodes.filter((n) => n.category === c);
          const isConcept = c === "concept";
          const hub = hubId(c);
          return (
            <section key={c} aria-labelledby={`cat-${c}`} className="bg-ink p-4">
              <h3 id={`cat-${c}`} className="label text-signal">
                {isConcept ? (
                  "Connecting ideas"
                ) : (
                  <button
                    type="button"
                    aria-pressed={selected?.kind === "node" && selected.id === hub}
                    onClick={() => toggle({ kind: "node", id: hub })}
                    className="uppercase hover:text-acid aria-pressed:text-acid"
                  >
                    {categoryLabels[c]}
                  </button>
                )}
              </h3>
              <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                {members.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      aria-pressed={selected?.kind === "node" && selected.id === n.id}
                      onClick={() => toggle({ kind: "node", id: n.id })}
                      className={`px-1 py-1 ${nodeClass(n.id)}`}
                    >
                      {n.label}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <h3 className="label mt-10">Dependency chains</h3>
      <ul className="mt-3 space-y-3 font-mono text-sm">
        {chains.map((c) => {
          const chainSel = selected?.kind === "chain" && selected.id === c.id;
          return (
            <li key={c.id}>
              <button
                type="button"
                aria-pressed={chainSel}
                onClick={() => toggle({ kind: "chain", id: c.id })}
                className={`block uppercase ${chainSel ? "text-acid" : "text-ash hover:text-acid"}`}
              >
                {c.label}
              </button>
              <p className="mt-1">
                {c.nodeIds.map((id, i) => (
                  <span key={id}>
                    {i > 0 ? <span aria-hidden="true" className="text-signal"> → </span> : null}
                    <button
                      type="button"
                      onClick={() => toggle({ kind: "node", id })}
                      className={`px-0.5 py-1 ${nodeClass(id)}`}
                    >
                      {c.path[i]}
                    </button>
                  </span>
                ))}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}