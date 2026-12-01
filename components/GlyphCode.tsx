"use client";
import { useEffect, useRef } from "react";
import { initialTyper, stepTyper, type TyperState } from "@/lib/typer";

// Decorative snippets. Illustrative code, not excerpts from the projects.
const CODE = [
  "// socket.c",
  "int fd = socket(AF_INET, SOCK_STREAM, 0);",
  "connect(fd, (struct sockaddr *)&addr, sizeof addr);",
  "send(fd, frame, len, 0);",
  "recv(fd, &ack, sizeof ack, 0);",
  "",
  "# pipeline.py",
  "entities = model.predict_entities(text, labels)",
  "for e in sorted(entities, key=lambda e: e[\"start\"]):",
  "    text = mask(text, e)",
  "",
  "X = engineer_features(df)",
  "model.fit(X_train, y_train)",
  "print(classification_report(y_test, model.predict(X_test)))",
  "",
  "// hero.ts",
  "const tl = gsap.timeline({ defaults: { ease: \"power3.out\" } });",
  "tl.to(\".name-letter\", { autoAlpha: 1, stagger: 0.04 });",
  "",
  "uniform float uTime;",
  "gl_FragColor = vec4(vec3(sin(uTime + uv.x)), 1.0);",
  "",
  "think(); build(); break_(); understand();",
  "while (true) repeat();",
  "",
];

const TEXT = "rgba(125,255,160,0.16)";
const CURSOR = "rgba(125,255,160,0.55)";

/**
 * Someone coding in the background: characters type left to right, line by line
 * down the screen, with a blinking block cursor. At the bottom it scrolls like a
 * terminal. Text is baked into an offscreen buffer, so each frame is one drawImage.
 */
export default function GlyphCode() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const buf = document.createElement("canvas");
    const bctx = buf.getContext("2d");
    if (!canvas || !ctx || !bctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1, fs = 13, lh = 20, cw = 8, x0 = 16, rows = 4, cols = 40;
    let st: TyperState = initialTyper();
    let pause = 0, acc = 0, raf = 0, last = 0, lastDraw = 0, running = false, visible = true;

    const baseline = (row: number) => 12 + row * lh + fs;

    const apply = () => {
      const ev = stepTyper(st, CODE, rows, cols);
      if (ev.type === "char") {
        if (ev.ch !== " ") bctx.fillText(ev.ch, x0 + ev.col * cw, baseline(ev.row));
        return;
      }
      if (ev.scroll) {
        bctx.setTransform(1, 0, 0, 1, 0, 0);
        bctx.globalCompositeOperation = "copy";
        bctx.drawImage(buf, 0, -lh * dpr);
        bctx.globalCompositeOperation = "source-over";
        bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      pause = ev.blank ? 120 : 140 + Math.random() * 320;
    };

    const draw = (now: number, steady: boolean) => {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(buf, 0, 0, w, h);
      if (steady || Math.floor(now / 530) % 2 === 0) {
        ctx.fillStyle = CURSOR;
        ctx.fillRect(x0 + st.col * cw, 12 + st.row * lh + 2, cw * 0.7, fs);
      }
    };

    const setup = () => {
      const r = canvas.getBoundingClientRect();
      const nw = Math.max(1, Math.round(r.width)), nh = Math.max(1, Math.round(r.height));
      w = nw; h = nh;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const c of [canvas, buf]) { c.width = w * dpr; c.height = h * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fs = w < 640 ? 11 : 13;
      lh = Math.round(fs * 1.6);
      bctx.font = `${fs}px 'JetBrains Mono', ui-monospace, monospace`;
      bctx.fillStyle = TEXT;
      cw = bctx.measureText("M").width || fs * 0.6;
      x0 = Math.max(16, Math.round(w * 0.04));
      rows = Math.max(3, Math.floor((h - 24) / lh));
      cols = Math.max(10, Math.floor((w - 2 * x0) / cw));
      st = initialTyper();
      pause = 0; acc = 0;
      if (reduce) {
        for (let i = 0; i < 6000 && !(st.row === rows - 1 && st.col > 12); i++) apply();
        draw(0, true);
      } else {
        draw(0, false);
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - lastDraw < 33) return; // ~30 fps is plenty for typing
      const dt = Math.min(100, now - last);
      last = now; lastDraw = now;
      if (pause > 0) pause -= dt;
      else {
        acc += dt;
        while (acc >= 0 && pause <= 0) {
          acc -= 22 + Math.random() * 22;
          apply();
          if (Math.random() < 0.015) pause = 200 + Math.random() * 300; // "thinking"
        }
      }
      draw(now, pause <= 0);
    };
    const start = () => {
      if (running || !visible || document.hidden || reduce) return;
      running = true; last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => { cancelAnimationFrame(raf); running = false; };

    setup();
    const ro = new ResizeObserver(() => {
      const r = canvas.getBoundingClientRect();
      if (Math.round(r.width) !== w || Math.abs(Math.round(r.height) - h) > 60) setup();
    });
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
    start();

    return () => {
      stop(); ro.disconnect(); io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full animate-[fadein_1.6s_ease_0.2s_both]"
    />
  );
}