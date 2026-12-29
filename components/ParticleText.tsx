"use client";
import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/gsap";
import { onThemeChange } from "@/lib/theme";

type Props = { text: string; as?: "h1" | "h2" | "h3" | "p" | "span"; id?: string; className?: string; outline?: boolean; start?: boolean };
type Dot = { x: number; y: number; vx: number; vy: number; tx: number; ty: number };


export function ParticleText({ text, as: Tag = "p", className = "", outline = false, start = true, id }: Props) {
  const host = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = host.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!el || !canvas || !ctx || !start || prefersReducedMotion()) return;

    const words = Array.from(el.querySelectorAll<HTMLElement>("[data-word]"));
    const pointer = { x: -999, y: -999 };
    let dots: Dot[] = [];
    let frame = 0;
    let dot = 2.2;
    let visible = false;
    let alive = true;

    const tick = () => {
      frame = 0;
      ctx.clearRect(0, 0, el.offsetWidth, el.offsetHeight);
      ctx.fillStyle = getComputedStyle(el).getPropertyValue(outline ? "-webkit-text-stroke-color" : "color");
      let moving = false;
      for (const d of dots) {
        const dx = d.x - pointer.x;
        const dy = d.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 45 && dist > 0) {
          d.vx += (dx / dist) * 2;
          d.vy += (dy / dist) * 2;
        }
        d.vx = (d.vx + (d.tx - d.x) * 0.04) * 0.82;
        d.vy = (d.vy + (d.ty - d.y) * 0.04) * 0.82;
        d.x += d.vx;
        d.y += d.vy;
        if (Math.abs(d.vx) + Math.abs(d.vy) > 0.05) moving = true;
        ctx.fillRect(d.x, d.y, dot, dot);
      }
      if (moving && visible) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame && visible) frame = requestAnimationFrame(tick);
    };

    const build = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (!alive || !w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;

      const cs = getComputedStyle(el);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      if ("letterSpacing" in ctx) ctx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
      ctx.textBaseline = "middle";
      ctx.fillStyle = ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      for (const word of words) {
        const t = word.textContent ?? "";
        ctx[outline ? "strokeText" : "fillText"](
          cs.textTransform === "uppercase" ? t.toUpperCase() : t,
          word.offsetLeft,
          word.offsetTop + word.offsetHeight / 2,
        );
      }

      // smaller headings need denser dots to stay readable
      const step = parseFloat(cs.fontSize) < 64 ? 2 : 3;
      dot = step === 2 ? 1.7 : 2.2;
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      dots = [];
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const i = (Math.floor(y * dpr) * canvas.width + Math.floor(x * dpr)) * 4;
          if (data[i + 3] > (outline ? 60 : 128)) {
            dots.push({ x: Math.random() * w, y: Math.random() * h, vx: 0, vy: 0, tx: x, ty: y });
          }
        }
      }
      ctx.clearRect(0, 0, w, h);
      words.forEach((word) => (word.style.opacity = "0")); // real text stays for screen readers
      wake();
    };

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      wake();
    };
    const leave = () => {
      pointer.x = pointer.y = -999;
      wake();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    }, { threshold: 0.4 });
    io.observe(el);

    let ro: ResizeObserver | undefined;
    document.fonts.ready.then(() => {
      if (!alive) return;
      ro = new ResizeObserver(build); // also runs once straight away
      ro.observe(el);
    });
    const offTheme = onThemeChange(wake);

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      io.disconnect();
      ro?.disconnect();
      offTheme();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      words.forEach((word) => (word.style.opacity = ""));
    };
  }, [text, outline, start]);

  return (
    <Tag id={id} ref={(node: HTMLElement | null) => { host.current = node; }} className={`relative ${outline ? "text-outline " : ""}${className}`}>
      {text.split(" ").map((word, i) => (
        <span key={i}>
          <span data-word>{word}</span>{" "}
        </span>
      ))}
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
    </Tag>
  );
}
