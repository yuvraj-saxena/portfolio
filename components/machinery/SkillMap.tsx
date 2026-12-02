"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createSim, scatter, step, type Sim } from "@/lib/graphSim";
import { edgeKey, orderedIds, resolveFocus, type Focus } from "@/lib/skillIndex";
import { onThemeChange, readPalette } from "@/lib/theme";

const smooth = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

type Props = { selected: Focus; onSelect: (f: Focus) => void };

/**
 * Canvas skills map. Hover/tap a node to light its dependency chain; arrow keys
 * move between skills when the map has focus. The list view is the full
 * alternative for anyone who prefers or needs it.
 */
export function SkillMap({ selected, onSelect }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hover, setHover] = useState<string | null>(null);

  const resolved = useMemo(
    () => resolveFocus(hover ? { kind: "node", id: hover } : selected),
    [hover, selected],
  );

  const resolvedRef = useRef(resolved);
  const selectedRef = useRef(selected);
  const onSelectRef = useRef(onSelect);
  const redrawRef = useRef<() => void>(() => {});
  const shuffleRef = useRef<() => void>(() => {});

  useEffect(() => {
    resolvedRef.current = resolved;
    redrawRef.current();
  }, [resolved]);
  useEffect(() => {
    selectedRef.current = selected;
    onSelectRef.current = onSelect;
  }, [selected, onSelect]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let sim: Sim | null = null;
    let raf = 0, last = 0, running = false, visible = true;
    let lastHover: string | null = null;
    let pal = readPalette();

    const settle = () => {
      if (!sim) return;
      sim.order = 1;
      for (let i = 0; i < 500; i++) step(sim);
    };

    const draw = () => {
      if (!sim) return;
      const { nodes, edges, w, h, order } = sim;
      const hl = resolvedRef.current;
      const on = hl.nodes.size > 0;
      const ea = smooth(order, 0.15, 0.85);
      const s = Math.sqrt(w * h) / 820;
      const labelsAll = w >= 900;
      ctx.clearRect(0, 0, w, h);

      // Faint territory around each category hub.
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${pal.paper},${0.07 * ea})`;
      for (const n of nodes) {
        if (!n.hub) continue;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 95 * s, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (const e of edges) {
        const a = nodes[e.a], b = nodes[e.b];
        const lit = hl.edges.has(edgeKey(a.id, b.id));
        let alpha: number, width: number, rgb: string;
        if (e.chain) {
          rgb = pal.signal;
          alpha = !on ? 0.8 : lit ? 1 : 0.08;
          width = lit ? 2.4 : 1.4;
        } else {
          rgb = pal.paper;
          alpha = !on ? 0.14 : lit ? 0.6 : 0.04;
          width = lit ? 1.4 : 1;
        }
        ctx.strokeStyle = `rgba(${rgb},${alpha * ea})`;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      ctx.font = "11px 'JetBrains Mono', ui-monospace, monospace";
      for (const n of nodes) {
        const lit = !on || hl.nodes.has(n.id);
        const size = n.size * 1.5;
        if (n.id === hl.primary) ctx.fillStyle = `rgb(${pal.acid})`;
        else if (n.hub) ctx.fillStyle = lit ? `rgb(${pal.signal})` : `rgba(${pal.signal},0.3)`;
        else ctx.fillStyle = lit ? `rgba(${pal.paper},0.95)` : `rgba(${pal.paper},0.22)`;
        ctx.fillRect(n.x - size / 2, n.y - size / 2, size, size);

        if (n.id === hl.primary) {
          ctx.strokeStyle = `rgb(${pal.acid})`;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(n.x - 9, n.y - 9, 18, 18);
        }

        const showLabel = n.hub || (on && lit) || (!on && labelsAll);
        if (showLabel) {
          const a = on ? (lit ? 0.95 : 0.3) : n.hub ? 0.7 : 0.5;
          ctx.fillStyle = `rgba(${pal.paper},${a * ea})`;
          ctx.fillText(n.hub ? n.label.toUpperCase() : n.label, n.x + size / 2 + 5, n.y + 4);
        }
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!sim) return;
      const dt = Math.min(50, now - last);
      last = now;
      sim.order = Math.min(1, sim.order + dt / 4500);
      step(sim);
      draw();
    };
    const start = () => {
      if (running || !visible || document.hidden || reduce) return;
      running = true; last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => { cancelAnimationFrame(raf); running = false; };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!sim) {
        sim = createSim(w, h, "centered");
      } else {
        const sx = w / sim.w, sy = h / sim.h;
        sim.nodes.forEach((n) => { n.x *= sx; n.y *= sy; });
        sim.w = w; sim.h = h;
      }
      if (reduce) { settle(); draw(); }
    };

    const hit = (e: PointerEvent | MouseEvent): string | null => {
      if (!sim) return null;
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      let best: string | null = null, bd = 18 * 18;
      for (const n of sim.nodes) {
        const d = (n.x - x) ** 2 + (n.y - y) ** 2;
        if (d < bd) { bd = d; best = n.id; }
      }
      return best;
    };
    const onMove = (e: PointerEvent) => {
      const id = hit(e);
      canvas.style.cursor = id ? "pointer" : "default";
      if (id !== lastHover) { lastHover = id; setHover(id); }
    };
    const onLeave = () => { canvas.style.cursor = "default"; lastHover = null; setHover(null); };
    const onClick = (e: MouseEvent) => {
      const id = hit(e);
      const cur = selectedRef.current;
      if (!id || (cur?.kind === "node" && cur.id === id)) onSelectRef.current(null);
      else onSelectRef.current({ kind: "node", id });
    };

    redrawRef.current = () => { if (reduce) draw(); };
    shuffleRef.current = () => {
      if (!sim) return;
      scatter(sim);
      sim.order = 0.1;
      if (reduce) { settle(); draw(); }
    };

    const offTheme = onThemeChange(() => { pal = readPalette(); if (reduce) draw(); });

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(canvas);
    const onVis = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVis);
    canvas.addEventListener("pointermove", onMove, { passive: true });
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("click", onClick);
    start();

    return () => {
      stop(); ro.disconnect(); io.disconnect(); offTheme();
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onClick);
      redrawRef.current = () => {};
      shuffleRef.current = () => {};
    };
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const cur = selected?.kind === "node" ? orderedIds.indexOf(selected.id) : -1;
    const n = orderedIds.length;
    let next: number;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (cur + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = cur <= 0 ? n - 1 : cur - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else if (e.key === "Escape") { onSelect(null); return; }
    else return;
    e.preventDefault();
    onSelect({ kind: "node", id: orderedIds[next] });
  };

  return (
    <div
      role="group"
      tabIndex={0}
      aria-label="Interactive skills map. Arrow keys move between skills, Escape clears the selection. A list view is also available."
      onKeyDown={onKeyDown}
      className="relative h-[32rem] border border-graphite bg-charcoal md:h-[36rem]"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
        style={{ touchAction: "pan-y" }}
      />
      <button
        type="button"
        onClick={() => shuffleRef.current()}
        className="absolute right-2 top-2 border border-ash bg-ink px-2 py-1 font-mono text-meta uppercase hover:border-acid hover:text-acid"
      >
        ↻ Shuffle
      </button>
    </div>
  );
}