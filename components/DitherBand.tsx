"use client";
import { useEffect, useRef } from "react";
import { bayer } from "@/lib/dither";
import { onThemeChange, readPalette, type Palette } from "@/lib/theme";

type Props = {
  /** "r,g,b" */
  color?: string;
  /** Theme colour name; follows the theme and wins over `color`. */
  tone?: keyof Palette;
  /** Where the dots are densest; they fade out the other way. */
  direction?: "down" | "up" | "left" | "right";
  /** Size of one dither pixel in CSS px. */
  cell?: number;
  /** Peak density, 0 to 1. */
  max?: number;
  /** Must set both width and height (e.g. "absolute inset-x-0 top-0 h-20 w-full"). */
  className?: string;
};

/** A static, ordered-dithered gradient. Drawn once per resize, so it costs nothing per frame. */
export function DitherBand({ color = "125,255,160", tone, direction = "down", cell = 3, max = 0.35, className = "" }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const paint = () => {
      const [R, G, B] = (tone ? readPalette()[tone] : color).split(",").map(Number);
      const r = canvas.getBoundingClientRect();
      const w = Math.ceil(r.width / cell), h = Math.ceil(r.height / cell);
      if (w < 1 || h < 1) return; // hidden (e.g. a closed dialog); redraws when it appears
      canvas.width = w; canvas.height = h;
      const img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const t =
            direction === "down" ? y / (h - 1 || 1)
            : direction === "up" ? 1 - y / (h - 1 || 1)
            : direction === "right" ? x / (w - 1 || 1)
            : 1 - x / (w - 1 || 1);
          if ((1 - t) * max > bayer(x, y)) {
            const i = (y * w + x) * 4;
            img.data[i] = R; img.data[i + 1] = G; img.data[i + 2] = B; img.data[i + 3] = 255;
          }
        }
      }
      ctx.putImageData(img, 0, 0);
    };

    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(canvas);
    const offTheme = onThemeChange(paint);
    return () => { ro.disconnect(); offTheme(); };
  }, [color, tone, direction, cell, max]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none block [image-rendering:pixelated] ${className}`}
    />
  );
}