"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { isHub, nodeById, orderedIds, resolveFocus, type Focus } from "@/lib/skillIndex";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { parseGalaxy, type GalaxyMesh } from "@/lib/galaxy";

const MODEL_URL = "/models/galaxy.bin";
const SPIN_SPEED = 0.00022; // rad/ms, ~28s per revolution. Raise for faster.
const TILT = 0.75;          // rad. View elevation: lower = more edge-on, higher = more top-down.
const TC = Math.cos(TILT), TS = Math.sin(TILT);
const TWO_PI = Math.PI * 2;

// Neon per category (replaces the old orange headings as the grouping cue).
const NEON: Record<string, string> = {
  programming: "#39ff14",
  "ai-ml": "#ff3df2",
  data: "#00f0ff",
  frontend: "#fff200",
  backend: "#ff9d00",
  systems: "#ff4d6d",
  tools: "#9d7bff",
  concept: "#ffffff",
};

// The baked disc's thin axis is X. Aligned coords: (x, y, z) = (py, -px, pz), so the
// disc lies flat in the x/z plane and y is its normal. Spin is about y, then a fixed tilt.
const VERT = `
precision mediump float;
attribute vec3 aPos; attribute vec3 aColor;
uniform float uSpread; uniform float uAngle; uniform vec2 uScale; uniform float uSize;
varying vec3 vColor;
const float TC = ${TC.toFixed(6)};
const float TS = ${TS.toFixed(6)};
void main() {
  vec3 a = vec3(aPos.y, -aPos.x, aPos.z);
  float c = cos(uAngle); float s = sin(uAngle);
  vec3 q = vec3(c * a.x + s * a.z, a.y, -s * a.x + c * a.z) * uSpread;
  float yy = q.y * TC - q.z * TS;
  gl_Position = vec4(q.x * uScale.x, yy * uScale.y, 0.0, 1.0);
  gl_PointSize = uSize;
  vColor = aColor;
}`;

const FRAG = `
precision mediump float;
uniform float uSpread;
varying vec3 vColor;
void main() {
  vec2 d = gl_PointCoord - vec2(0.5);
  float r = length(d);
  if (r > 0.5) discard;
  float a = smoothstep(0.5, 0.0, r) * uSpread;
  gl_FragColor = vec4(vColor, a);
}`;

type Gl = {
  gl: WebGLRenderingContext;
  count: number;
  loc: Record<"spread" | "angle" | "scale" | "size", WebGLUniformLocation | null>;
};

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.error("[SkillMap] shader compile error:", gl.getShaderInfoLog(sh));
    return null;
  }
  return sh;
}

function initGl(canvas: HTMLCanvasElement, mesh: GalaxyMesh): Gl | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, VERT), fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return null;
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error("[SkillMap] program link error:", gl.getProgramInfoLog(prog));
    return null;
  }
  gl.useProgram(prog);

  const posLoc = gl.getAttribLocation(prog, "aPos");
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh.pos, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 3, gl.SHORT, true, 0, 0);

  const colLoc = gl.getAttribLocation(prog, "aColor");
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh.col, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(colLoc);
  gl.vertexAttribPointer(colLoc, 3, gl.UNSIGNED_BYTE, true, 0, 0);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  gl.disable(gl.DEPTH_TEST);

  return {
    gl, count: mesh.count,
    loc: {
      spread: gl.getUniformLocation(prog, "uSpread"),
      angle: gl.getUniformLocation(prog, "uAngle"),
      scale: gl.getUniformLocation(prog, "uScale"),
      size: gl.getUniformLocation(prog, "uSize"),
    },
  };
}

function drawGl(g: Gl, w: number, h: number, dpr: number, spread: number, angle: number, ux: number, uy: number) {
  const { gl, loc } = g;
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1f(loc.spread, spread);
  gl.uniform1f(loc.angle, angle);
  gl.uniform2f(loc.scale, ux, uy);
  gl.uniform1f(loc.size, 2.2 * dpr);
  gl.drawArrays(gl.POINTS, 0, g.count);
}

// Skills only. Category headings are gone from the map (they still exist in the list view).
const NAV_IDS = orderedIds.filter((id) => !isHub(id));
const LABELS = NAV_IDS.map((id) => {
  const n = nodeById.get(id)!;
  return { id, label: n.label, color: NEON[n.category as string] ?? NEON.concept };
});

type Anchor = { x: number; y: number; z: number }; // aligned coords (disc flat in x/z)

/** Static ring, used until the model has loaded or if it fails. */
function ringAnchors(): Map<string, Anchor> {
  const radii = [0.8, 0.74, 0.68];
  const m = new Map<string, Anchor>();
  LABELS.forEach((l, i) => {
    const a = ((i + 0.5) / LABELS.length) * TWO_PI;
    const r = radii[i % 3];
    m.set(l.id, { x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r });
  });
  return m;
}

/** Binds every skill to one real star in the OUTER shell of the disc. Labels are spread
 *  evenly by azimuth, alternating between three outer radii so neighbours don't collide.
 *  Nothing is placed near the core. */
function buildAnchors(mesh: GalaxyMesh): { map: Map<string, Anchor>; rFit: number } {
  const n = mesh.count;
  const ax = new Float32Array(n), ay = new Float32Array(n), az = new Float32Array(n);
  const rr = new Float32Array(n), th = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const px = mesh.pos[i * 3] / 32767, py = mesh.pos[i * 3 + 1] / 32767, pz = mesh.pos[i * 3 + 2] / 32767;
    ax[i] = py; ay[i] = -px; az[i] = pz;
    rr[i] = Math.hypot(ax[i], az[i]);
    th[i] = Math.atan2(az[i], ax[i]);
  }
  const sorted = Float32Array.from(rr).sort();
  const pct = (p: number) => sorted[Math.min(n - 1, Math.floor(p * n))];
  const levels = [pct(0.985), pct(0.95), pct(0.915)];

  const m = LABELS.length;
  const used = new Set<number>();
  const map = new Map<string, Anchor>();
  LABELS.forEach((l, i) => {
    const target = -Math.PI + ((i + 0.5) / m) * TWO_PI;
    const level = levels[i % 3];
    let win = (Math.PI / m) * 1.5, best = -1;
    while (best < 0 && win < Math.PI * 2) {
      let bestScore = Infinity;
      for (let j = 0; j < n; j++) {
        if (used.has(j)) continue;
        let d = th[j] - target;
        d = Math.atan2(Math.sin(d), Math.cos(d)); // wrap to [-pi, pi]
        if (Math.abs(d) > win) continue;
        const score = Math.abs(rr[j] - level) + 0.05 * Math.abs(d);
        if (score < bestScore) { bestScore = score; best = j; }
      }
      win *= 2;
    }
    if (best >= 0) {
      used.add(best);
      map.set(l.id, { x: ax[best], y: ay[best], z: az[best] });
    }
  });
  return { map, rFit: levels[0] };
}

type Props = { selected: Focus; onSelect: (f: Focus) => void };

/**
 * Clean-theme skills view. The baked galaxy is turned flat, spins about its own axis
 * (horizontal motion, around the core) and is seen at a fixed tilt. Each skill is bound
 * to one outer star and shares that star's exact transform: one motion, not two.
 */
export function SkillMap({ selected, onSelect }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRefs = useRef(new Map<string, HTMLButtonElement>());
  const [hover, setHover] = useState<string | null>(null);
  const [webglOk, setWebglOk] = useState(true);

  const resolved = useMemo(
    () => resolveFocus(hover ? { kind: "node", id: hover } : selected),
    [hover, selected],
  );
  const resolvedRef = useRef(resolved);
  useEffect(() => { resolvedRef.current = resolved; }, [resolved]);

  const replayRef = useRef<() => void>(() => {});

  useEffect(() => {
    const box = boxRef.current, canvas = canvasRef.current;
    if (!box || !canvas) return;
    const reduce = prefersReducedMotion();

    let mesh: GalaxyMesh | null = null, loading = false;
    let gl: Gl | null = null, glFailed = false;
    let anchors = ringAnchors(), rFit = 0.8;
    let raf = 0, running = false, visible = false;
    let last = 0, angle = 0;
    const spreadState = { v: reduce ? 1 : 0 };
    let cssW = 0, cssH = 0, dpr = 1, S = 0; // S = pixels per model unit

    const placeLabels = () => {
      const sp = spreadState.v;
      const c = Math.cos(angle), s = Math.sin(angle);
      const { nodes } = resolvedRef.current;
      const on = nodes.size > 0;
      for (const l of LABELS) {
        const el = labelRefs.current.get(l.id);
        const a = anchors.get(l.id);
        if (!el || !a) continue;
        // Same maths as the vertex shader: spin about y, then tilt about x.
        const qx = (c * a.x + s * a.z) * sp;
        const qz = (-s * a.x + c * a.z) * sp;
        const qy = a.y * sp;
        const yy = qy * TC - qz * TS;
        const zz = qy * TS + qz * TC;
        const depth = Math.min(1, Math.max(0, 0.5 + (0.5 * zz) / rFit));
        el.style.transform = `translate(-50%,-50%) translate(${qx * S}px, ${-yy * S}px)`;
        const lit = !on || nodes.has(l.id);
        el.style.opacity = String(Math.max(0, sp * 1.2 - 0.2) * (0.5 + 0.5 * depth) * (lit ? 1 : 0.25));
        el.style.zIndex = String(Math.round(depth * 50));
      }
    };

    const draw = () => {
      if (gl && cssW > 0) drawGl(gl, canvas.width, canvas.height, dpr, spreadState.v, angle, (2 * S) / cssW, (2 * S) / cssH);
      placeLabels();
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(50, now - last);
      last = now;
      if (!reduce) angle = (angle + dt * SPIN_SPEED) % TWO_PI; // wrapped: keeps mobile mediump precise
      draw();
    };
    const start = () => {
      if (running || !visible || document.hidden) return;
      running = true; last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => { cancelAnimationFrame(raf); running = false; };

    const resize = () => {
      const r = box.getBoundingClientRect();
      cssW = Math.max(1, Math.round(r.width)); cssH = Math.max(1, Math.round(r.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = cssW * dpr; canvas.height = cssH * dpr;
      // Fit the outer ring: room for label text horizontally, tilt-compressed vertically.
      const sx = (cssW / 2 - 110) / rFit;
      const sy = (cssH / 2 - 36) / (rFit * TS + 0.08);
      S = Math.max(80, Math.min(sx, sy));
      draw();
    };

    replayRef.current = () => {
      if (reduce) return;
      spreadState.v = 0;
      gsap.to(spreadState, { v: 1, duration: 2.2, ease: "power3.out" });
    };

    const load = async () => {
      if (mesh || loading) return;
      loading = true;
      try {
        const res = await fetch(MODEL_URL);
        if (!res.ok) throw new Error(`galaxy.bin: HTTP ${res.status}`);
        mesh = parseGalaxy(await res.arrayBuffer());
        const built = buildAnchors(mesh);
        if (built.map.size === LABELS.length) { anchors = built.map; rFit = built.rFit; }
        gl = initGl(canvas, mesh);
        if (!gl) glFailed = true;
      } catch (err) {
        glFailed = true;
        console.error("[SkillMap] model unavailable, showing skills only:", err);
      }
      setWebglOk(!glFailed);
      resize();
      if (!reduce) gsap.to(spreadState, { v: 1, duration: 2.2, ease: "power3.out" });
      start();
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) { void load(); start(); } else stop();
    }, { rootMargin: "300px" });
    io.observe(box);
    const ro = new ResizeObserver(resize);
    ro.observe(box);
    const onVis = () => { if (document.hidden) stop(); else start(); };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      stop(); io.disconnect(); ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      replayRef.current = () => {};
    };
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const cur = selected?.kind === "node" ? NAV_IDS.indexOf(selected.id) : -1;
    const n = NAV_IDS.length;
    let next: number;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (cur + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = cur <= 0 ? n - 1 : cur - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else if (e.key === "Escape") { onSelect(null); return; }
    else return;
    e.preventDefault();
    onSelect({ kind: "node", id: NAV_IDS[next] });
  };

  return (
    <div
      ref={boxRef}
      role="group"
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label="Interactive skills galaxy. Arrow keys move between skills, Escape clears the selection. A list view is also available."
      className="relative h-[32rem] overflow-hidden border border-graphite bg-charcoal md:h-[36rem]"
    >
      {webglOk && (
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      )}
      <div className="absolute inset-0">
        {LABELS.map((l) => {
          const primary = resolved.primary === l.id;
          const color = primary ? "#ffffff" : l.color;
          return (
            <button
              key={l.id}
              ref={(el) => { if (el) labelRefs.current.set(l.id, el); else labelRefs.current.delete(l.id); }}
              type="button"
              onMouseEnter={() => setHover(l.id)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(l.id)}
              onBlur={() => setHover(null)}
              onClick={() => onSelect(selected?.kind === "node" && selected.id === l.id ? null : { kind: "node", id: l.id })}
              style={{
                color,
                textShadow: primary
                  ? `0 0 4px #fff, 0 0 14px ${l.color}`
                  : `0 0 6px ${l.color}aa, 0 0 2px #000`,
              }}
              className="absolute left-1/2 top-1/2 whitespace-nowrap font-mono text-meta font-semibold"
            >
              {l.label}
            </button>
          );
        })}
      </div>
      {!webglOk && (
        <p className="absolute bottom-2 left-2 font-mono text-meta text-ash/70">
          model unavailable — showing skills only
        </p>
      )}
      <button
        type="button"
        onClick={() => replayRef.current()}
        className="absolute right-2 top-2 z-[60] border border-ash bg-ink px-2 py-1 font-mono text-meta uppercase hover:border-acid hover:text-acid"
      >
        ↻ Replay
      </button>
    </div>
  );
}