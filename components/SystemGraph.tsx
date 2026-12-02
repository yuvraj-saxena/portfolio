"use client";
import { useEffect, useRef } from "react";
import { createSim, step, type Sim } from "@/lib/graphSim";
import { onThemeChange, readPalette } from "@/lib/theme";

const smooth = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Decorative canvas: the skills graph assembling itself from noise.
 * Cursor repels nodes; a click shatters it and it rebuilds. Paused off-screen
 * and in background tabs; static when reduced motion is requested.
 */
export default function SystemGraph() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let sim: Sim | null = null;
    let raf = 0, last = 0, running = false, visible = true;
    let pal = readPalette();

    const draw = () => {
      if (!sim) return;
      const { nodes, edges, w, h, order } = sim;
      const ea = smooth(order, 0.15, 0.85);
      ctx.clearRect(0, 0, w, h);

      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${pal.paper},${0.14 * ea})`;
      ctx.beginPath();
      for (const e of edges) if (!e.chain) {
        ctx.moveTo(nodes[e.a].x, nodes[e.a].y); ctx.lineTo(nodes[e.b].x, nodes[e.b].y);
      }
      ctx.stroke();

      ctx.lineWidth = 1.4;
      ctx.strokeStyle = `rgba(${pal.signal},${0.8 * ea})`;
      ctx.beginPath();
      for (const e of edges) if (e.chain) {
        ctx.moveTo(nodes[e.a].x, nodes[e.a].y); ctx.lineTo(nodes[e.b].x, nodes[e.b].y);
      }
      ctx.stroke();

      ctx.font = "10px 'JetBrains Mono', ui-monospace, monospace";
      for (const n of nodes) {
        ctx.fillStyle = n.hot > 0.15 ? `rgb(${pal.acid})` : n.hub ? `rgb(${pal.signal})` : `rgba(${pal.paper},0.85)`;
        const s = n.size + n.hot * 2;
        ctx.fillRect(n.x - s / 2, n.y - s / 2, s, s);
        if (n.hub) {
          ctx.fillStyle = `rgba(${pal.paper},${0.55 * ea})`;
          ctx.fillText(n.label.toUpperCase(), n.x + 10, n.y + 3);
        }
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!sim) return;
      const dt = Math.min(50, now - last);
      last = now;
      sim.order = Math.min(1, sim.order + dt / 7000);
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
        sim = createSim(w, h);
      } else {
        const sx = w / sim.w, sy = h / sim.h;
        sim.nodes.forEach((n) => { n.x *= sx; n.y *= sy; });
        sim.w = w; sim.h = h;
      }
      if (reduce) {
        sim.order = 1;
        for (let i = 0; i < 500; i++) step(sim);
        draw();
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!sim) return;
      const r = canvas.getBoundingClientRect();
      sim.mouse.x = e.clientX - r.left; sim.mouse.y = e.clientY - r.top;
    };
    const onLeave = () => { if (sim) sim.mouse.x = sim.mouse.y = -9999; };
    const onDown = (e: PointerEvent) => {
      if (!sim || reduce) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("a, button")) return;
      const r = canvas.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom) return;
      sim.order = 0.12; // BREAK. then rebuild.
      sim.nodes.forEach((n) => { n.vx += (Math.random() - 0.5) * 30; n.vy += (Math.random() - 0.5) * 30; });
    };
    const onVis = () => {
      if (document.hidden) stop();
      else start();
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
    document.addEventListener("visibilitychange", onVis);
    if (!reduce) {
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      document.addEventListener("pointerleave", onLeave);
    }
    start();

    return () => {
      stop(); ro.disconnect(); io.disconnect(); offTheme();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-90" />;
}