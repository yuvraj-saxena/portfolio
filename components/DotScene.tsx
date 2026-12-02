"use client";
import { useEffect, useRef } from "react";
import { bayer } from "@/lib/dither";
import { onThemeChange, readPalette } from "@/lib/theme";

const COLS = 74, ROWS = 38;
type Grid = boolean[][];

const makeGrid = (): Grid => Array.from({ length: ROWS }, () => Array<boolean>(COLS).fill(false));
const put = (g: Grid, x: number, y: number) => {
  if (x >= 0 && x < COLS && y >= 0 && y < ROWS) g[y][x] = true;
};

function windowFrame(g: Grid) {
  for (let x = 0; x < COLS; x++) { put(g, x, 0); put(g, x, ROWS - 1); put(g, x, 5); }
  for (let y = 0; y < ROWS; y++) { put(g, 0, y); put(g, COLS - 1, y); }
  for (let y = 2; y <= 3; y++) for (let x = 66; x <= 69; x++) put(g, x, y); // title-bar button
  for (let x = 4; x <= 30; x += 2) put(g, x, 2); // dotted "title"
}

/** A sphere shaded with ordered dithering. */
function globe(g: Grid, ox: number, oy: number) {
  const R = 10;
  for (let y = 0; y <= 2 * R; y++) {
    for (let x = 0; x <= 2 * R; x++) {
      const nx = (x - R) / R, ny = (y - R) / R, r2 = nx * nx + ny * ny;
      if (r2 > 1) continue;
      const light = Math.max(0, -0.5 * nx - 0.5 * ny + 0.7 * Math.sqrt(1 - r2));
      if (0.12 + 0.88 * Math.min(1, light * 1.1) > bayer(x, y)) put(g, ox + x, oy + y);
    }
  }
}

/** A small retro computer. */
function computer(g: Grid, ox: number, oy: number) {
  for (let x = 0; x < 20; x++) { put(g, ox + x, oy); put(g, ox + x, oy + 13); }
  for (let y = 0; y < 14; y++) { put(g, ox, oy + y); put(g, ox + 19, oy + y); }
  for (let y = 2; y <= 11; y++) for (let x = 2; x <= 17; x++) if (0.3 > bayer(x, y)) put(g, ox + x, oy + y);
  for (let x = 6; x <= 13; x++) put(g, ox + x, oy + 14);
  for (let x = 0; x < 22; x++) { put(g, ox + x, oy + 15); put(g, ox + x, oy + 19); }
  for (let y = 15; y <= 19; y++) { put(g, ox, oy + y); put(g, ox + 21, oy + y); }
  for (let x = 3; x <= 18; x += 2) put(g, ox + x, oy + 17);
}

/**
 * Dot-matrix illustration: a dithered globe, four blinking "packets", a retro computer,
 * inside a dotted window. Drawn once on a canvas (no SVG bloat in the HTML).
 */
export function DotScene({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let pal = readPalette();
    const g = makeGrid();
    windowFrame(g); globe(g, 5, 9); computer(g, 48, 11);

    const paint = () => {
      const w = Math.round(canvas.getBoundingClientRect().width);
      if (w < 2) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const h = Math.round((w * ROWS) / COLS);
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const p = w / COLS, rad = p * 0.36;
      ctx.fillStyle = `rgb(${pal.paper})`;
      ctx.beginPath();
      g.forEach((row, y) => row.forEach((on, x) => {
        if (!on) return;
        const cx = x * p + p / 2, cy = y * p + p / 2;
        ctx.moveTo(cx + rad, cy);
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      }));
      ctx.fill();
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(canvas);
    const offTheme = onThemeChange(() => { pal = readPalette(); paint(); });
    return () => { ro.disconnect(); offTheme(); };
  }, []);

  return (
    <div aria-hidden="true" className={`relative ${className}`}>
      <canvas ref={ref} className="block aspect-[74/38] w-full" />
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className="dot-blink absolute aspect-square w-[2%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-acid"
          style={{ left: `${((31 + i * 4 + 0.5) / COLS) * 100}%`, top: `${(19.5 / ROWS) * 100}%`, animationDelay: `${i * 0.25}s` }}
        />
      ))}
    </div>
  );
}