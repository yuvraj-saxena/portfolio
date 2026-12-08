"use client";
import { useEffect, useState } from "react";
import { chains, resolveFocus, type Focus } from "@/lib/skillIndex";
import { getTheme, onThemeChange } from "@/lib/theme";
import { SkillList } from "./SkillList";
import { SkillMap } from "./SkillMap";
import { SkillTerminal } from "./SkillTerminal";

type View = "map" | "list";
const NARROW_QUERY = "(max-width: 639px)";

export function SkillExplorer() {
  // Server and no-JS render the list; the map takes over once the page is live.
  const [view, setView] = useState<View>("list");
  const [selected, setSelected] = useState<Focus>(null);
  const [crt, setCrt] = useState(false);
  // Below this width the galaxy has no room to breathe, so mobile always gets
  // the list view (the CRT terminal already wraps and is unaffected by this).
  const [narrow, setNarrow] = useState(false);
  useEffect(() => setView("map"), []);
  useEffect(() => {
    setCrt(getTheme() === "crt");
    return onThemeChange(() => setCrt(getTheme() === "crt"));
  }, []);
  useEffect(() => {
    const mq = window.matchMedia(NARROW_QUERY);
    setNarrow(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setNarrow(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const summary = resolveFocus(selected).summary;
  const chip = "border px-3 py-2 font-mono text-meta uppercase";
  const forcedList = narrow && !crt;
  const showingMap = view === "map" && !forcedList;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        {forcedList ? null : (
          <div role="group" aria-label="View" className="flex">
            {(["map", "list"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={`${chip} ${view === v ? "border-acid bg-acid text-ink" : "border-ash hover:border-acid hover:text-acid"}`}
              >
                {v === "map" && crt ? "terminal" : v}
              </button>
            ))}
          </div>
        )}

        <span aria-hidden="true" className="hidden h-6 w-px bg-graphite sm:block" />

        <div role="group" aria-label="Highlight a dependency chain" className="flex flex-wrap gap-2">
          {chains.map((c) => {
            const on = selected?.kind === "chain" && selected.id === c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => setSelected(on ? null : { kind: "chain", id: c.id })}
                className={`${chip} ${on ? "border-signal bg-signal text-ink" : "border-signal/60 text-signal hover:border-signal"}`}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        {selected ? (
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="font-mono text-meta uppercase text-ash underline underline-offset-4 hover:text-acid"
          >
            Clear
          </button>
        ) : null}
      </div>

      <p aria-live="polite" className="mt-4 min-h-12 max-w-3xl font-mono text-sm text-paper/80">
        {summary}
      </p>

      <div className="mt-2">
        {view === "map" && crt ? (
          <SkillTerminal selected={selected} onSelect={setSelected} />
        ) : showingMap ? (
          <>
            <SkillMap selected={selected} onSelect={setSelected} />
            <p className="mt-2 font-mono text-meta text-ash">
              Hover or tap a node. With the map focused, arrow keys move between skills and Esc clears.
            </p>
          </>
        ) : (
          <SkillList selected={selected} onSelect={setSelected} />
        )}
      </div>
    </div>
  );
}