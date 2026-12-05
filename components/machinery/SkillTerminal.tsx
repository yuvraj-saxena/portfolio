"use client";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { BORDER_MS, CELL_MS, CHAIN_MS, PRELUDE_MS, buildSchedule } from "@/lib/terminalLayout";
import { chains, resolveFocus, type Focus } from "@/lib/skillIndex";

type Props = { selected: Focus; onSelect: (f: Focus) => void };

const PROMPT = "$ ./mount-skills --all";
let booted = false; // the boot plays once per visit; "reboot" replays it
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const same = (a: Focus, b: Focus) => !!a && !!b && a.kind === b.kind && a.id === b.id;

/**
 * CRT-theme skills view: a boot log that mounts each skill group as a strip of "+" and "=".
 * Real text and real buttons (no canvas), so it is selectable, searchable and screen-reader friendly.
 */
export function SkillTerminal({ selected, onSelect }: Props) {
  const innerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [cols, setCols] = useState(60);
  const [started, setStarted] = useState(false);
  const [run, setRun] = useState(0);
  const [t, setT] = useState(0);
  const [hover, setHover] = useState<string | null>(null);

  const sched = useMemo(() => buildSchedule(cols), [cols]);
  const done = t === Infinity;
  const resolved = useMemo(
    () => resolveFocus(hover ? { kind: "node", id: hover } : selected),
    [hover, selected],
  );
  const on = resolved.nodes.size > 0;

  // How many characters fit on a line.
  useEffect(() => {
    const inner = innerRef.current, m = measureRef.current;
    if (!inner || !m) return;
    const measure = () => {
      const cw = m.getBoundingClientRect().width / 10;
      if (cw > 0) setCols(Math.max(24, Math.floor(inner.getBoundingClientRect().width / cw)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(inner);
    return () => ro.disconnect();
  }, []);

  // Start when scrolled into view.
  useEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setStarted(true); }, { threshold: 0.15 });
    io.observe(inner);
    return () => io.disconnect();
  }, []);

  // The boot clock.
  useEffect(() => {
    if (!started) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || booted) { setT(Infinity); return; }
    setT(0);
    const t0 = performance.now();
    const id = window.setInterval(() => {
      const x = performance.now() - t0;
      if (x >= sched.total) { window.clearInterval(id); booted = true; setT(Infinity); }
      else setT(x);
    }, 40);
    return () => window.clearInterval(id);
  }, [started, run, sched.total]);

  const reboot = () => { booted = false; setT(0); setRun((r) => r + 1); };
  const skip = () => { booted = true; setT(Infinity); };

  const cls = (id: string) => {
    if (selected?.kind === "node" && selected.id === id) return "bg-acid text-ink";
    if (on && resolved.nodes.has(id)) return "text-signal";
    if (on) return "text-paper/55 hover:text-paper";
    return "text-paper hover:text-acid";
  };
  const pick = (f: Focus) => onSelect(same(selected, f) ? null : f);
  const hide = (visible: boolean) => (visible ? "" : "invisible");
  const line = "whitespace-pre leading-[1.4]";

  const promptChars = done ? PROMPT.length : Math.floor(clamp01(t / PRELUDE_MS) * PROMPT.length);

  return (
    <div className="relative border border-graphite bg-charcoal p-4 font-mono text-xs sm:text-sm" aria-busy={!done}>
      <span ref={measureRef} aria-hidden="true" className="invisible absolute left-0 top-0 whitespace-pre">MMMMMMMMMM</span>

      <div className="flex items-start justify-between gap-3">
        <p className={`${line} text-phosphor`}>
          {PROMPT.slice(0, promptChars)}
          {done ? null : <span className="dot-blink">█</span>}
        </p>
        <div className="flex shrink-0 gap-3 text-meta uppercase text-ash">
          {done ? null : <button type="button" onClick={skip} className="hover:text-acid">[ skip boot ]</button>}
          <button type="button" onClick={reboot} className="hover:text-acid">[ reboot ]</button>
        </div>
      </div>

      <div ref={innerRef} className="mt-3 overflow-x-auto">
        {sched.strips.map((s) => {
          const strip = done || t >= s.start;
          const ok = done || t >= s.end;
          const count = s.rows.reduce((n, r) => n + r.cells.length, 0);
          const hubSelected = !!s.hub && selected?.kind === "node" && selected.id === s.hub;
          return (
            <section key={s.cat} aria-label={`${s.title} skills`} className={`mt-4 ${hide(strip)}`}>
              <p className={`${line} text-ash`}>
                <span className={ok ? "text-signal" : "text-ash"}>{ok ? "[ OK ]" : "[ .. ]"}</span>{" "}
                {s.hub ? (
                  <button
                    type="button"
                    aria-pressed={hubSelected}
                    onClick={() => pick({ kind: "node", id: s.hub! })}
                    className={`uppercase ${hubSelected ? "bg-acid text-ink" : "text-paper hover:text-acid"}`}
                  >
                    {s.title}
                  </button>
                ) : (
                  <span className="uppercase text-paper">{s.title}</span>
                )}{" "}
                · {count} modules
              </p>

              {s.rows.map((row, ri) => {
                const local = done ? Infinity : t - row.start;
                const n = row.cells.length;
                const top = done ? row.border.length : Math.floor(clamp01(local / BORDER_MS) * row.border.length);
                const bottom = done
                  ? row.border.length
                  : Math.floor(clamp01((local - BORDER_MS - n * CELL_MS) / BORDER_MS) * row.border.length);
                return (
                  <div key={ri} role="group" aria-label={`${s.title} row ${ri + 1}`} className="mt-1">
                    <div aria-hidden="true" className={`${line} text-ash`}>{row.border.slice(0, Math.max(0, top)) || "\u00a0"}</div>
                    <div className={`${line} ${hide(done || local >= BORDER_MS)}`}>
                      <span className="text-ash">|</span>
                      {row.cells.map((c, k) => (
                        <Fragment key={c.id}>
                          <button
                            type="button"
                            aria-pressed={selected?.kind === "node" && selected.id === c.id}
                            onClick={() => pick({ kind: "node", id: c.id })}
                            onMouseEnter={() => setHover(c.id)}
                            onMouseLeave={() => setHover(null)}
                            className={`${cls(c.id)} ${hide(done || local - BORDER_MS >= k * CELL_MS)}`}
                          >
                            {` ${c.label} `}
                          </button>
                          <span className="text-ash">|</span>
                        </Fragment>
                      ))}
                    </div>
                    <div aria-hidden="true" className={`${line} text-ash`}>{row.border.slice(0, Math.max(0, bottom)) || "\u00a0"}</div>
                  </div>
                );
              })}
            </section>
          );
        })}

        <section aria-label="Dependency chains" className={`mt-5 ${hide(done || t >= sched.chainsStart)}`}>
          <p className={`${line} text-ash`}>&gt; resolving dependency chains ...</p>
          <ul className="mt-1 space-y-1">
            {chains.map((c, i) => {
              const chainSel = selected?.kind === "chain" && selected.id === c.id;
              return (
                <li key={c.id} className={hide(done || t >= sched.chainsStart + (i + 1) * CHAIN_MS)}>
                  <span className="text-signal">[ OK ]</span>{" "}
                  <button
                    type="button"
                    aria-pressed={chainSel}
                    onClick={() => pick({ kind: "chain", id: c.id })}
                    className={`uppercase ${chainSel ? "bg-acid text-ink" : "text-ash hover:text-acid"}`}
                  >
                    {c.label}
                  </button>
                  <div className="flex flex-wrap items-center">
                    {c.nodeIds.map((id, k) => (
                      <Fragment key={id}>
                        {k > 0 ? <span aria-hidden="true" className="px-1 text-signal">-&gt;</span> : null}
                        <button type="button" onClick={() => pick({ kind: "node", id })} className={cls(id)}>
                          {c.path[k]}
                        </button>
                      </Fragment>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className={`${line} mt-2 text-phosphor ${hide(done || t >= sched.chainsStart + (chains.length + 1) * CHAIN_MS)}`}>
            [ OK ] ready · select a module <span className="dot-blink">█</span>
          </p>
        </section>
      </div>
    </div>
  );
}