"use client";
import { useEffect, useRef, useState } from "react";
import { Placeholder } from "@/components/Placeholder";
import { prefersReducedMotion } from "@/lib/gsap";
import { getTheme, onThemeChange, type Theme } from "@/lib/theme";

const TARGET_COLS = 360;          // dots across the screen. Higher = smaller dots.
const MIN_CELL = 3.5, MAX_CELL = 6; // css px limits for one dot cell
const CONTRAST = 1.15;
const TINT: [number, number, number] = [192, 24, 24]; // #c01818, normal theme only
const TINT_MIX = 0.25;
const PULSE = 0.6 * 0.16;
const PULSE_HZ = 0.35;
const FRAME_MS = 33;
const DPR_CAP = 1.5;
const MAX_DEVICE_PX = 4.5e6;      // keeps memory sane on big screens
const TAU = Math.PI * 2;

type Source = { src: string; anchorY?: number };
type Props = {
  /** Normal theme: red-tinted, as in the recipe. */
  clean: Source;
  /** CRT theme: the photo's own colours, no tint, no green. */
  crt: Source;
  className?: string;
};

type Grid = {
  cols: number; rows: number; cell: number;
  lum: Float32Array; plain: Uint8ClampedArray; tinted: Uint8ClampedArray;
};

function sample(img: HTMLImageElement, cols: number, rows: number, cell: number, anchorY: number): Grid {
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const aspect = cols / rows;
  let sw = iw, sh = ih;
  if (iw / ih > aspect) sw = ih * aspect; else sh = iw / aspect;
  const sx = (iw - sw) / 2, sy = (ih - sh) * anchorY;

  const S = 2;
  const c = document.createElement("canvas");
  c.width = cols * S; c.height = rows * S;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.imageSmoothingQuality = "high";
  x.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height).data;

  const lum = new Float32Array(cols * rows);
  const plain = new Uint8ClampedArray(cols * rows * 3);
  const tinted = new Uint8ClampedArray(cols * rows * 3);
  const n = S * S;
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      let r = 0, g = 0, b = 0;
      for (let y = 0; y < S; y++) {
        for (let xx = 0; xx < S; xx++) {
          const i = ((cy * S + y) * c.width + cx * S + xx) * 4;
          r += d[i]; g += d[i + 1]; b += d[i + 2];
        }
      }
      r /= n * 255; g /= n * 255; b /= n * 255;
      const k = cy * cols + cx;
      lum[k] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const s = 0.95 / Math.max(r, g, b, 1e-3); // same hue at full brightness; dot size carries tone
      const v = [r * s, g * s, b * s];
      for (let ch = 0; ch < 3; ch++) {
        plain[k * 3 + ch] = v[ch] * 255;
        tinted[k * 3 + ch] = 255 * (v[ch] * (1 - TINT_MIX) + v[ch] * (TINT[ch] / 255) * TINT_MIX);
      }
    }
  }
  return { cols, rows, cell, lum, plain, tinted };
}

/** Rasterises round dots straight into a pixel buffer (anti-aliased), then blits once. */
function paintLayer(
  canvas: HTMLCanvasElement, buf: ImageData, g: Grid, colors: Uint8ClampedArray, dpr: number, sign: number,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width, h = canvas.height, data = buf.data;
  data.fill(0);
  const cd = g.cell * dpr;           // dot cell size in device px
  const maxR = cd * 0.5 * 0.96;
  for (let cy = 0; cy < g.rows; cy++) {
    for (let cx = 0; cx < g.cols; cx++) {
      const k = cy * g.cols + cx;
      const wave = sign * PULSE * Math.sin(cx * g.cell * 0.03 + cy * g.cell * 0.018);
      const L = (g.lum[k] - 0.5) * CONTRAST + 0.5 + wave;
      if (L <= 0.05) continue;
      const r = maxR * Math.sqrt(Math.min(1, L));
      if (r < 0.35) continue;
      const ccx = (cx + 0.5) * cd, ccy = (cy + 0.5) * cd;
      const x0 = Math.max(0, Math.floor(ccx - r - 1)), x1 = Math.min(w - 1, Math.ceil(ccx + r + 1));
      const y0 = Math.max(0, Math.floor(ccy - r - 1)), y1 = Math.min(h - 1, Math.ceil(ccy + r + 1));
      const R = colors[k * 3], G = colors[k * 3 + 1], B = colors[k * 3 + 2];
      for (let y = y0; y <= y1; y++) {
        const dy = y + 0.5 - ccy;
        for (let x = x0; x <= x1; x++) {
          const dx = x + 0.5 - ccx;
          let a = r - Math.sqrt(dx * dx + dy * dy) + 0.5;
          if (a <= 0) continue;
          if (a > 1) a = 1;
          const i = (y * w + x) * 4, A = a * 255;
          if (A > data[i + 3]) { data[i] = R; data[i + 1] = G; data[i + 2] = B; data[i + 3] = A; }
        }
      }
    }
  }
  ctx.putImageData(buf, 0, 0);
}

/**
 * Full-screen fine halftone image behind the hero. Transparent where the image is dark,
 * so the page-wide GlyphBackground keeps showing through. Image and colour follow the theme.
 */
export default function DitherPortrait({ clean, crt, className = "" }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const cvA = useRef<HTMLCanvasElement>(null);
  const cvB = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<{ state: "loading" | "ready" | "missing"; src?: string }>({ state: "loading" });

  const cleanSrc = clean.src, cleanY = clean.anchorY ?? 0.5;
  const crtSrc = crt.src, crtY = crt.anchorY ?? 0.5;

  useEffect(() => {
    const el = wrap.current, a = cvA.current, b = cvB.current;
    if (!el || !a || !b) return;
    b.style.opacity = "0";

    const reduce = prefersReducedMotion();
    const cache = new Map<string, HTMLImageElement>();
    let active: { img: HTMLImageElement; anchorY: number } | null = null;
    let grid: Grid | null = null;
    let theme: Theme = getTheme();
    let token = 0, disposed = false, timer = 0;
    let W = 0, H = 0;
    let time = 0, raf = 0, running = false, visible = true, lastNow = 0, lastDraw = 0;

    const loadImage = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const hit = cache.get(src);
        if (hit) { resolve(hit); return; }
        const im = new Image();
        im.decoding = "async";
        im.onload = () => { cache.set(src, im); resolve(im); };
        im.onerror = () => reject(new Error(src));
        im.src = src;
      });

    const build = () => {
      if (!active || W < 1 || H < 1) return;
      const dpr = Math.max(0.75, Math.min(window.devicePixelRatio || 1, DPR_CAP, Math.sqrt(MAX_DEVICE_PX / (W * H))));
      const cell = Math.min(MAX_CELL, Math.max(MIN_CELL, W / TARGET_COLS));
      const g = sample(active.img, Math.ceil(W / cell), Math.ceil(H / cell), cell, active.anchorY);
      grid = g;
      const w = Math.round(W * dpr), h = Math.round(H * dpr);
      a.width = w; a.height = h; b.width = w; b.height = h;
      const buf = new ImageData(w, h);
      const colors = theme === "crt" ? g.plain : g.tinted;
      paintLayer(a, buf, g, colors, dpr, reduce ? 0 : -1);   // A: dots a touch smaller in some areas
      if (!reduce) paintLayer(b, buf, g, colors, dpr, 1);    // B: a touch bigger there; B fades in and out
      setStatus({ state: "ready" });
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      time += Math.min(64, now - lastNow) / 1000;
      lastNow = now;
      if (now - lastDraw < FRAME_MS) return;
      lastDraw = now;
      b.style.opacity = String(0.5 + 0.5 * Math.sin(time * TAU * PULSE_HZ));
    };
    const start = () => {
      if (running || reduce || !visible || document.hidden || !grid) return;
      running = true; lastNow = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => { cancelAnimationFrame(raf); running = false; };

    // Only the active theme's image is fetched; the other loads if the theme is switched.
    const loadSource = async (t: Theme) => {
      const s = t === "crt" ? { src: crtSrc, anchorY: crtY } : { src: cleanSrc, anchorY: cleanY };
      const mine = ++token;
      try {
        const img = await loadImage(s.src);
        if (disposed || mine !== token) return;
        active = { img, anchorY: s.anchorY };
        build();
        start();
      } catch {
        if (!disposed && mine === token) setStatus({ state: "missing", src: s.src });
      }
    };

    const measure = () => {
      const r = el.getBoundingClientRect();
      return [Math.round(r.width), Math.round(r.height)] as const;
    };
    [W, H] = measure();

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start(); else stop();
    });
    io.observe(el);
    const ro = new ResizeObserver(() => {
      const [w, h] = measure();
      if (w < 1 || h < 1) return;
      if (!grid) { W = w; H = h; build(); start(); return; }
      // Ignore small height changes (mobile URL bar). Rebuild is debounced.
      if (w === W && Math.abs(h - H) < 120) return;
      W = w; H = h;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { build(); start(); }, 200);
    });
    ro.observe(el);
    const onVis = () => { if (document.hidden) stop(); else start(); };
    document.addEventListener("visibilitychange", onVis);
    const offTheme = onThemeChange(() => { theme = getTheme(); void loadSource(theme); });

    void loadSource(theme);

    return () => {
      disposed = true;
      window.clearTimeout(timer);
      stop(); io.disconnect(); ro.disconnect(); offTheme();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [cleanSrc, cleanY, crtSrc, crtY]);

  return (
    <div ref={wrap} aria-hidden="true" className={`overflow-hidden ${className}`}>
      <div className={`absolute inset-0 transition-opacity duration-1000 ${status.state === "ready" ? "opacity-100" : "opacity-0"}`}>
        <canvas ref={cvA} className="absolute inset-0 h-full w-full" />
        <canvas ref={cvB} className="absolute inset-0 h-full w-full" />
      </div>
      {status.state === "missing" ? (
        <Placeholder
          what="Hero background image"
          hint={`Save the image as public${status.src}`}
          className="absolute inset-x-6 top-1/3"
        />
      ) : null}
    </div>
  );
}