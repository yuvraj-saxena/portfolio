"use client";
import { useEffect, useRef } from "react";
import { DIST, FIT, LIGHT, makeRaster, parseHead, rasterAscii, toneMap, type HeadMesh, type Raster } from "@/lib/head";
import { getTheme, onThemeChange, readPalette } from "@/lib/theme";

const MESH_URL = "/models/alexander.bin";
const TEX_URL = "/models/alexander.jpg";
const SWAY = 0.5;        // radians, each way
const SWAY_SPEED = 0.35; // radians per second: about an 18 s cycle
const BOB = 0.035;       // vertical float, in model units (the head is 2 tall)
const BOB_SPEED = 0.8;
const CHARS = " .'`,:;-~_=+*^/|\\!?[]{}()<>1ilxznuvcrXZNO0#%&@$";

const VERT = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec2 aUv;
uniform float uAngle; uniform float uBob; uniform float uDist; uniform vec2 uScale;
varying vec2 vUv; varying vec3 vN; varying float vY;
void main() {
  float c = cos(uAngle); float s = sin(uAngle);
  vec3 p = vec3(c * aPos.x + s * aPos.z, aPos.y + uBob, -s * aPos.x + c * aPos.z);
  vN = vec3(c * aNor.x + s * aNor.z, aNor.y, -s * aNor.x + c * aNor.z);
  vUv = aUv; vY = aPos.y;
  float w = (uDist - p.z) / uDist;
  gl_Position = vec4(p.x * uScale.x, p.y * uScale.y, -p.z * 0.5, w);
}`;

const FRAG = `
precision mediump float;
uniform sampler2D uTex; uniform vec3 uLight;
varying vec2 vUv; varying vec3 vN; varying float vY;
void main() {
  vec3 tex = texture2D(uTex, vUv).rgb;
  vec3 n = normalize(vN);
  float diff = max(dot(n, uLight), 0.0);
  vec3 col = tex * (0.78 + 0.34 * diff);
  col *= vec3(1.07, 1.02, 0.90);                       // warm grade: sun-kissed
  float rim = pow(clamp(1.0 - n.z, 0.0, 1.0), 2.2);
  col += vec3(1.0, 0.86, 0.55) * rim * 0.5;            // warm rim light
  float a = smoothstep(-1.0, -0.55, vY);               // dissolve at the neck cut
  gl_FragColor = vec4(col * a, a);
}`;

type Gl = {
  gl: WebGLRenderingContext;
  count: number;
  ready: boolean;
  loc: Record<"angle" | "bob" | "dist" | "scale" | "light", WebGLUniformLocation | null>;
};

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
}

function initGl(canvas: HTMLCanvasElement, mesh: HeadMesh, onReady: () => void): Gl | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, VERT), fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return null;
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const attr = (name: string, data: Float32Array, size: number) => {
    const loc = gl.getAttribLocation(prog, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  };
  attr("aPos", mesh.pos, 3); attr("aNor", mesh.nor, 3); attr("aUv", mesh.uv, 2);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.uniform1i(gl.getUniformLocation(prog, "uTex"), 0);

  const state: Gl = {
    gl, count: mesh.idx.length, ready: false,
    loc: {
      angle: gl.getUniformLocation(prog, "uAngle"), bob: gl.getUniformLocation(prog, "uBob"),
      dist: gl.getUniformLocation(prog, "uDist"), scale: gl.getUniformLocation(prog, "uScale"),
      light: gl.getUniformLocation(prog, "uLight"),
    },
  };
  const tex = gl.createTexture();
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D); // the texture is 1024x1024, a power of two
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    state.ready = true;
    onReady();
  };
  img.src = TEX_URL;
  return state;
}

function drawGl(g: Gl, w: number, h: number, angle: number, bob: number) {
  const { gl, loc } = g;
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  if (!g.ready) return;
  gl.uniform1f(loc.angle, angle);
  gl.uniform1f(loc.bob, bob);
  gl.uniform1f(loc.dist, DIST);
  gl.uniform2f(loc.scale, (FIT * h) / w, FIT);
  gl.uniform3f(loc.light, LIGHT[0], LIGHT[1], LIGHT[2]);
  gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_SHORT, 0);
}

type Ascii = { raster: Raster; atlas: HTMLCanvasElement; n: number; acw: number; alh: number };

/** Glyph atlas sorted by how much ink each character really has, so the ramp is monotonic. */
function buildAscii(mesh: HeadMesh, w: number, h: number, dpr: number, rgb: string): Ascii {
  const cellCss = Math.min(9, Math.max(5.5, w / dpr / 68));
  const acw = Math.max(4, Math.round(cellCss * dpr));
  const alh = Math.round(acw * 1.9);
  const font = `${Math.round(acw / 0.6)}px 'JetBrains Mono', ui-monospace, monospace`;

  const probe = document.createElement("canvas");
  probe.width = acw; probe.height = alh;
  const pc = probe.getContext("2d", { willReadFrequently: true })!;
  pc.font = font; pc.textBaseline = "middle"; pc.fillStyle = "#fff";
  const ramp = Array.from(CHARS)
    .map((ch) => {
      pc.clearRect(0, 0, acw, alh);
      pc.fillText(ch, 0, alh / 2);
      const d = pc.getImageData(0, 0, acw, alh).data;
      let ink = 0;
      for (let i = 3; i < d.length; i += 4) ink += d[i];
      return { ch, ink };
    })
    .sort((a, b) => a.ink - b.ink)
    .map((x) => x.ch);

  const atlas = document.createElement("canvas");
  atlas.width = acw * ramp.length; atlas.height = alh;
  const ac = atlas.getContext("2d")!;
  ac.font = font; ac.textBaseline = "middle"; ac.fillStyle = `rgb(${rgb})`;
  ramp.forEach((ch, i) => ac.fillText(ch, i * acw, alh / 2));

  return { raster: makeRaster(mesh, Math.floor(w / acw), Math.floor(h / alh)), atlas, n: ramp.length, acw, alh };
}

function drawAscii(ctx: CanvasRenderingContext2D, a: Ascii, mesh: HeadMesh, w: number, h: number, angle: number, bob: number) {
  rasterAscii(mesh, a.raster, a.acw, a.alh, angle, bob);
  ctx.clearRect(0, 0, w, h);
  const { cols, rows, bright } = a.raster;
  const ox = Math.floor((w - cols * a.acw) / 2), oy = Math.floor((h - rows * a.alh) / 2);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const v = bright[y * cols + x];
      if (v < 0) continue;
      const k = Math.min(a.n - 1, Math.floor(toneMap(v) * a.n));
      if (k < 1) continue;
      ctx.drawImage(a.atlas, k * a.acw, 0, a.acw, a.alh, ox + x * a.acw, oy + y * a.alh, a.acw, a.alh);
    }
  }
}

/**
 * The bust hovers slowly in the centre. Theme "clean": the textured 3D scan with a warm
 * sun-kissed rim and glow. Theme "crt": the same mesh rasterised into code-like glyphs,
 * with no glow. Loads only when near the viewport; paused off-screen.
 */
export function AlexanderHead({ className = "w-[min(26rem,86vw)]" }: { className?: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const txRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = boxRef.current, glc = glRef.current, txc = txRef.current;
    const txx = txc?.getContext("2d");
    if (!box || !glc || !txc || !txx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let mesh: HeadMesh | null = null, loading = false;
    let gl: Gl | null = null, glFailed = false, ascii: Ascii | null = null;
    let dpr = 1, useGl = false;
    let raf = 0, running = false, visible = false, lastDraw = 0, t0 = 0;

    const draw = (now: number) => {
      if (!mesh) return;
      const t = (now - t0) / 1000;
      const angle = reduce ? 0 : Math.sin(t * SWAY_SPEED) * SWAY;
      const bob = reduce ? 0 : Math.sin(t * BOB_SPEED) * BOB;
      if (useGl && gl) drawGl(gl, glc.width, glc.height, angle, bob);
      else if (ascii) drawAscii(txx, ascii, mesh, txc.width, txc.height, angle, bob);
    };

    const reveal = () => {
      glc.style.opacity = useGl && gl?.ready ? "1" : "0";
      txc.style.opacity = useGl ? "0" : "1";
    };

    const setMode = () => {
      if (!mesh) return;
      const crt = getTheme() === "crt";
      if (!crt && !gl && !glFailed) {
        gl = initGl(glc, mesh, () => { reveal(); draw(performance.now()); });
        if (!gl) glFailed = true;
      }
      useGl = !crt && !!gl;
      if (!useGl) {
        const pal = readPalette();
        ascii = buildAscii(mesh, txc.width, txc.height, dpr, crt ? pal.signal : pal.paper);
      }
      glc.style.display = useGl ? "block" : "none";
      txc.style.display = useGl ? "none" : "block";
      reveal();
      draw(performance.now());
    };

    const resize = () => {
      const r = box.getBoundingClientRect();
      const w = Math.round(r.width), h = Math.round(r.height);
      if (w < 2 || h < 2) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const c of [glc, txc]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      setMode();
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!useGl && now - lastDraw < 33) return; // glyphs look right at about 30 fps
      lastDraw = now;
      draw(now);
    };
    const start = () => {
      if (running || !visible || document.hidden || reduce || !mesh) return;
      running = true;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => { cancelAnimationFrame(raf); running = false; };

    const load = async () => {
      if (mesh || loading) return;
      loading = true;
      try {
        const res = await fetch(MESH_URL);
        if (!res.ok) throw new Error(String(res.status));
        mesh = parseHead(await res.arrayBuffer());
        t0 = performance.now();
        resize();
        start();
      } catch {
        /* leave the stage empty: the rest of the page works without it */
      }
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) { void load(); start(); }
      else stop();
    }, { rootMargin: "300px" });
    io.observe(box);
    const ro = new ResizeObserver(resize);
    ro.observe(box);
    const offTheme = onThemeChange(setMode);
    const onVis = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      stop(); io.disconnect(); ro.disconnect(); offTheme();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div
      ref={boxRef}
      role="img"
      aria-label="Bust of Alexander the Great, hovering and turning slowly"
      className={`relative mx-auto aspect-[4/5] ${className}`}
    >
      <div aria-hidden="true" className="head-glow pointer-events-none absolute -inset-[30%]" />
      <canvas ref={glRef} className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-1000" />
      <canvas ref={txRef} className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-1000" />
    </div>
  );
}