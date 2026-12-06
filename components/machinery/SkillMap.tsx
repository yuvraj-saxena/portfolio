"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { categoryLabels } from "@/content";
import { edgeKey, isHub, nodeById, orderedIds, resolveFocus, type Focus } from "@/lib/skillIndex";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { parseGalaxy, type GalaxyMesh } from "@/lib/galaxy";

const MODEL_URL = "/models/galaxy.bin";
const SPIN_SPEED = 0.00022; // rad/ms: a slow, steady revolve (~28s per turn)

const VERT = `
precision mediump float;
attribute vec3 aPos; attribute vec3 aColor;
uniform float uSpread; uniform float uAngle; uniform vec2 uScale; uniform float uSize;
varying vec3 vColor;
void main() {
  float c = cos(uAngle); float s = sin(uAngle);
  vec3 p = vec3(c * aPos.x + s * aPos.z, aPos.y, -s * aPos.x + c * aPos.z) * uSpread;
  gl_Position = vec4(p.x * uScale.x, p.y * uScale.y, 0.0, 1.0);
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

function drawGl(g: Gl, w: number, h: number, dpr: number, spread: number, angle: number) {
  const { gl, loc } = g;
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1f(loc.spread, spread);
  gl.uniform1f(loc.angle, angle);
  gl.uniform2f(loc.scale, Math.min(1, h / w), Math.min(1, w / h));
  gl.uniform1f(loc.size, 2.2 * dpr);
  gl.drawArrays(gl.POINTS, 0, g.count);
}

type LabelInfo = { id: string; label: string; hub: boolean; ring: number; baseAngle: number };
const labelText = (id: string) => (isHub(id) ? categoryLabels[id.slice(4) as never] : nodeById.get(id)!.label);
const LABELS: LabelInfo[] = (() => {
  const hubs = orderedIds.filter(isHub);
  const rest = orderedIds.filter((id) => !isHub(id));
  return [
    ...hubs.map((id, i) => ({ id, label: labelText(id), hub: true, ring: 0, baseAngle: (i / hubs.length) * Math.PI * 2 })),
    ...rest.map((id, i) => ({ id, label: labelText(id), hub: false, ring: 1, baseAngle: (i / rest.length) * Math.PI * 2 })),
  ];
})();

type Anchor = { x: number; y: number; z: number };

/** Picks one real model point per label. Hubs get the outermost points (least
 *  occluded, most legible); everything else is spread evenly through the rest.
 *  This is what makes a label "a star": its position IS that point's position. */
function buildAnchors(mesh: GalaxyMesh): Map<string, Anchor> {
  const n = mesh.count;
  const xyz = (i: number): Anchor => ({ x: mesh.pos[i * 3] / 32767, y: mesh.pos[i * 3 + 1] / 32767, z: mesh.pos[i * 3 + 2] / 32767 });
  const idx = Array.from({ length: n }, (_, i) => i).sort((a, b) => {
    const pa = xyz(a), pb = xyz(b);
    return (pb.x ** 2 + pb.y ** 2 + pb.z ** 2) - (pa.x ** 2 + pa.y ** 2 + pa.z ** 2); // outermost first
  });

  const hubs = LABELS.filter((l) => l.hub);
  const rest = LABELS.filter((l) => !l.hub);
  const map = new Map<string, Anchor>();
  hubs.forEach((l, i) => map.set(l.id, xyz(idx[i])));
  const remaining = idx.slice(hubs.length);
  rest.forEach((l, i) => map.set(l.id, xyz(remaining[Math.floor((i / rest.length) * remaining.length)])));
  return map;
}

type Props = { selected: Focus; onSelect: (f: Focus) => void };

/**
 * Clean-theme skills view: a baked star-field model (public/models/galaxy.bin)
 * expands from a point and revolves slowly around its centre (rotation about Y,
 * so the only on-screen motion is horizontal). Each skill label is bound to one
 * real point and shares its exact transform — one motion, not two. CRT theme is
 * untouched (SkillTerminal). Falls back to a static ellipse if the model fails
 * to load, so the page still works without it.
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
    let anchors: Map<string, Anchor> | null = null;
    let raf = 0, running = false, visible = false;
    let last = 0, angle = 0;
    const spreadState = { v: reduce ? 1 : 0 };
    let cssW = 0, cssH = 0, dpr = 1;

    const placeLabels = () => {
      const sx = Math.min(1, cssH / cssW), sy = Math.min(1, cssW / cssH);
      const c = Math.cos(angle), s = Math.sin(angle);
      const minDim = Math.min(cssW, cssH);
      const fallbackRadii = [minDim * 0.24, minDim * 0.42];

      for (const l of LABELS) {
        const el = labelRefs.current.get(l.id);
        if (!el) continue;
        let px: number, py: number;
        const p = anchors?.get(l.id);
        if (p) {
          // Bound to a real point in the model: identical rotation, identical motion.
          const rx = (c * p.x + s * p.z) * spreadState.v;
          const ry = p.y * spreadState.v; // untouched by a Y-axis rotation -> purely horizontal drift
          px = rx * sx * (cssW / 2);
          py = -ry * sy * (cssH / 2);
        } else {
          // No model (still loading or failed): simple static ellipse so the page still works.
          const r = fallbackRadii[l.ring] * spreadState.v;
          px = Math.cos(l.baseAngle) * r;
          py = Math.sin(l.baseAngle) * 0.55 * r;
        }
        el.style.transform = `translate(-50%,-50%) translate(${px}px, ${py}px)`;
        el.style.opacity = String(Math.max(0, spreadState.v * 1.2 - 0.2));
      }
    };

    const draw = () => {
      if (gl) drawGl(gl, canvas.width, canvas.height, dpr, spreadState.v, angle);
      placeLabels();
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(50, now - last);
      last = now;
      if (!reduce) angle += dt * SPIN_SPEED;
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
        anchors = buildAnchors(mesh);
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

  const on = resolved.nodes.size > 0;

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
          const lit = !on || resolved.nodes.has(l.id);
          const primary = resolved.primary === l.id;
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
              className={[
                "absolute left-1/2 top-1/2 whitespace-nowrap font-mono text-meta transition-colors",
                l.hub ? "uppercase" : "",
                primary ? "text-acid" : l.hub ? (lit ? "text-signal" : "text-signal/30") : lit ? "text-paper/90" : "text-paper/25",
              ].join(" ")}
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
        className="absolute right-2 top-2 border border-ash bg-ink px-2 py-1 font-mono text-meta uppercase hover:border-acid hover:text-acid"
      >
        ↻ Replay
      </button>
    </div>
  );
}