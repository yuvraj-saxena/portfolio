"use client";
import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/gsap";
import { onThemeChange } from "@/lib/theme";

const CHARACTERS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const FONT_SIZE = 10;
const MAX_WAVES = 12;
const TRAIL = 12;
const TRAIL_LIFE = 700;
const WAVE_LIFE = 4;
const WAVE_GAP = 0.3;
const WAVE_SPEED = 560;
const WAVE_SLOWDOWN = 0.66;
const WAVE_EDGE = 10;
const WAVE_TAIL = 30;
const DRIFT = [-30, 12] as const;
const ACTIVITY_DECAY = 900;
const HAZE = 0.1;       // base brightness of the drifting glyph cloud. Raise for a stronger background.
const HOVER_INK = 0.3;  // brightness of the mouse trail
const DPR_CAP = 1.5;    // fragment cost scales with dpr squared
const FRAME_MS = 32;    // ~30fps cap

const VERTEX = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D atlas;
uniform vec2 size;
uniform vec2 cell;
uniform float dpr;
uniform float count;
uniform float time;
uniform float rest;
uniform float haze;
uniform float hoverInk;
uniform float activity;
uniform vec2 drift;
uniform vec3 color;
uniform vec3 accent;
uniform vec4 waves[${MAX_WAVES * 2}];
uniform vec4 trail[${TRAIL}];

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float smoothNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float outline(float kind, float angle, float phase) {
  if (kind < 0.5) return 1.0;
  if (kind < 1.5) {
    float s = sin(angle);
    float c = cos(angle);
    return (2.0 - 2.0 * s + s * sqrt(abs(c)) / (s + 1.4)) * 0.42;
  }
  return 1.0 + 0.14 * sin(3.0 * angle + phase) + 0.08 * sin(5.0 * angle - phase * 1.3);
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 index = floor(pixel / cell);
  vec2 point = (index + 0.5) * cell / dpr;

  float ring = 0.0;
  for (int i = 0; i < ${MAX_WAVES}; i++) {
    vec4 a = waves[i * 2];
    vec4 b = waves[i * 2 + 1];
    if (a.w <= 0.0) continue;
    vec2 v = point - a.xy;
    float angle = atan(-v.y, v.x);
    float shape = mix(1.0, outline(b.x, angle, b.z), b.y);
    shape *= 1.0 + 0.07 * sin(3.0 * angle + b.z + b.w) + 0.05 * sin(5.0 * angle - b.z * 1.7 - b.w * 1.3) + 0.03 * sin(9.0 * angle + b.w * 2.1);
    float d = length(v) - a.z * shape;
    float k = d > 0.0 ? d / ${WAVE_EDGE.toFixed(1)} : d / ${WAVE_TAIL.toFixed(1)};
    ring = max(ring, exp(-k * k) * a.w);
  }

  float hover = 0.0;
  for (int i = 0; i < ${TRAIL}; i++) {
    vec4 t = trail[i];
    if (t.w <= 0.0) continue;
    vec2 v = point - t.xy;
    hover += t.w * exp(-dot(v, v) / (2.0 * t.z * t.z));
  }
  hover = min(hover, 1.0);

  mat2 turn = mat2(0.82, 0.57, -0.57, 0.82);
  vec2 q = turn * (point - drift);
  float blob = smoothNoise(vec2(q.x / 140.0, q.y / 80.0) + vec2(time * 0.04, 0.0)) * 0.62
    + smoothNoise(vec2(q.x / 62.0, q.y / 36.0) + vec2(3.7, time * 0.06)) * 0.38;
  float grain = smoothNoise(vec2(q.x / 30.0, q.y / 14.0) + vec2(time * 0.2, 7.3));
  float cloud = blob * (0.82 + 0.24 * grain);
  float mask = pow(smoothstep(0.47 - 0.2 * activity, 0.84, cloud), 2.6);

  float seed = hash(index);
  float epoch = floor(time * 0.08 * (0.4 + seed) + seed * 97.0);
  float character = floor(hash(index + epoch * 0.137) * count);
  vec2 local = fract(pixel / cell);
  float ink = pow(texture2D(atlas, vec2((character + local.x) / count, local.y)).a, 1.7);

  float grey = ink * clamp(rest + haze * mask * (1.0 + 0.3 * activity) + hoverInk * hover * (0.6 + 0.4 * mask), 0.0, 1.0);
  float blue = ink * ring * 0.72;
  float alpha = grey + blue - grey * blue;
  vec3 tint = color * grey * (1.0 - blue) + accent * blue;
  gl_FragColor = vec4(tint, alpha);
}
`;

type Wave = { x: number; y: number; kind: number; phase: number; strength: number; start: number };

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error("[GlyphBackground] shader compile error:", gl.getShaderInfoLog(shader));
    return null;
  }
  return shader;
}

let probe: CanvasRenderingContext2D | null = null;
function toRgb(color: string): [number, number, number] {
  probe ??= document.createElement("canvas").getContext("2d");
  if (!probe) return [0.9, 0.9, 0.9];
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return [d[0]! / 255, d[1]! / 255, d[2]! / 255];
}

function drawAtlas(cellWidth: number, cellHeight: number, font: string) {
  const atlas = document.createElement("canvas");
  atlas.width = Math.ceil(cellWidth * CHARACTERS.length);
  atlas.height = Math.ceil(cellHeight);
  const context = atlas.getContext("2d")!;
  context.font = font;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#fff";
  for (let i = 0; i < CHARACTERS.length; i++)
    context.fillText(CHARACTERS[i]!, (i + 0.5) * cellWidth, cellHeight / 2);
  return atlas;
}

type Frame = {
  width: number; height: number; dpr: number; cell: [number, number];
  time: number; activity: number; drift: [number, number];
  color: [number, number, number]; accent: [number, number, number];
  waves: Float32Array; trail: Float32Array;
};

function createRenderer(gl: WebGLRenderingContext) {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("[GlyphBackground] program link error:", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    atlas: at("atlas"), size: at("size"), cell: at("cell"), dpr: at("dpr"), count: at("count"),
    time: at("time"), rest: at("rest"), haze: at("haze"), hoverInk: at("hoverInk"),
    activity: at("activity"), drift: at("drift"), color: at("color"), accent: at("accent"),
    waves: at("waves"), trail: at("trail"),
  };
  gl.uniform1i(u.atlas, 0);
  gl.uniform1f(u.count, CHARACTERS.length);
  gl.uniform1f(u.rest, 0);
  gl.uniform1f(u.haze, HAZE);
  gl.uniform1f(u.hoverInk, HOVER_INK);

  return {
    atlas(image: HTMLCanvasElement) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    },
    draw(f: Frame) {
      gl.viewport(0, 0, f.width, f.height);
      gl.uniform2f(u.size, f.width, f.height);
      gl.uniform2f(u.cell, f.cell[0], f.cell[1]);
      gl.uniform1f(u.dpr, f.dpr);
      gl.uniform1f(u.time, f.time);
      gl.uniform1f(u.activity, f.activity);
      gl.uniform2f(u.drift, f.drift[0], f.drift[1]);
      gl.uniform3f(u.color, f.color[0], f.color[1], f.color[2]);
      gl.uniform3f(u.accent, f.accent[0], f.accent[1], f.accent[2]);
      gl.uniform4fv(u.waves, f.waves);
      gl.uniform4fv(u.trail, f.trail);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/**
 * Page-wide glyph field behind everything. Colour comes from the CSS `color` of this
 * element (.glyph-bg in globals.css): white in the normal theme, phosphor green in CRT.
 * Mouse trail and click ripples listen on window, since content sits above this layer.
 */
export function GlyphBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current, container = containerRef.current;
    if (!canvas || !container) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
    const renderer = gl ? createRenderer(gl) : null;
    if (!renderer) return;
    const reduce = prefersReducedMotion();

    let width = 0, height = 0, dpr = 1, atlasDpr = 0;
    let cell: [number, number] = [7, 13];
    let time = 0; // ms, advances only while playing
    let frames = 0, colorKey = "";
    let color: [number, number, number] = [0.9, 0.9, 0.9];
    let accent: [number, number, number] = [0.9, 0.9, 0.9];
    let waves: Wave[] = [];
    let trailPts: { x: number; y: number; t: number }[] = [];
    let energy = { value: 0, at: 0 };
    const wavesBuf = new Float32Array(MAX_WAVES * 8);
    const trailBuf = new Float32Array(TRAIL * 4);

    const resize = (force: boolean) => {
      const rect = container.getBoundingClientRect();
      // Mobile URL-bar show/hide changes height a little; don't rebuild the canvas for that.
      if (!force && Math.round(rect.width) === width && Math.abs(rect.height - height) < 160) return;
      width = Math.round(rect.width);
      height = Math.round(rect.height);
      dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, DPR_CAP));
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      if (dpr !== atlasDpr) {
        atlasDpr = dpr;
        const font = `${FONT_SIZE * dpr}px Menlo, ui-monospace, SFMono-Regular, Consolas, monospace`;
        const measure = document.createElement("canvas").getContext("2d")!;
        measure.font = font;
        cell = [Math.round(measure.measureText("0").width), Math.round(FONT_SIZE * 1.25 * dpr)];
        renderer.atlas(drawAtlas(cell[0], cell[1], font));
      }
    };

    const draw = (looping = false) => {
      if (width === 0 || height === 0) return;
      if (!looping || frames++ % 30 === 0) {
        const text = getComputedStyle(container).color || "#e5e5e5";
        if (text !== colorKey) {
          colorKey = text;
          color = toRgb(text);
          accent = color;
        }
      }
      waves = waves.filter((w) => (time - w.start) / 1000 < WAVE_LIFE);
      wavesBuf.fill(0);
      waves.forEach((wave, i) => {
        const age = (time - wave.start) / 1000;
        if (age <= 0) return;
        const radius = (WAVE_SPEED * age) / (1 + WAVE_SLOWDOWN * age);
        const fade =
          Math.min(1, age / 0.05) *
          Math.exp(-Math.max(0, age - 0.4) / 1.3) *
          Math.min(1, (WAVE_LIFE - age) / 0.5);
        wavesBuf[i * 8] = wave.x;
        wavesBuf[i * 8 + 1] = wave.y;
        wavesBuf[i * 8 + 2] = radius;
        wavesBuf[i * 8 + 3] = fade * wave.strength;
        wavesBuf[i * 8 + 4] = wave.kind;
        wavesBuf[i * 8 + 5] = 0.12 + 0.5 * Math.min(1, age / 2.2);
        wavesBuf[i * 8 + 6] = wave.phase;
        wavesBuf[i * 8 + 7] = age * 3;
      });
      trailBuf.fill(0);
      trailPts.forEach((p, i) => {
        const age = (time - p.t) / TRAIL_LIFE;
        if (age < 0 || age >= 1) return;
        trailBuf[i * 4] = p.x;
        trailBuf[i * 4 + 1] = p.y;
        trailBuf[i * 4 + 2] = 40 + 25 * age;
        trailBuf[i * 4 + 3] = 0.3 * (1 - age) * (1 - age);
      });
      const seconds = time / 1000;
      const activity = energy.value * Math.exp(-Math.max(0, time - energy.at) / ACTIVITY_DECAY);
      renderer.draw({
        activity, width: canvas.width, height: canvas.height, dpr, cell, time: seconds,
        drift: [DRIFT[0] * seconds, DRIFT[1] * seconds],
        color, accent, waves: wavesBuf, trail: trailBuf,
      });
    };

    const spawn = (x: number, y: number) => {
      const kind = 1 + Math.floor(Math.random() * 2);
      const phase = Math.random() * Math.PI * 2;
      for (const [delay, strength] of [[0, 1], [WAVE_GAP, 0.55]] as const) {
        waves = [...waves.slice(1 - MAX_WAVES), { x, y, kind, phase, strength, start: time + delay * 1000 }];
      }
    };

    const local = (e: PointerEvent) => {
      const r = container.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      const { x, y } = local(e);
      const last = trailPts[trailPts.length - 1];
      const current = energy.value * Math.exp(-Math.max(0, time - energy.at) / ACTIVITY_DECAY);
      energy = { value: Math.min(1, current + (last ? Math.hypot(x - last.x, y - last.y) : 0) / 600), at: time };
      if (last && Math.hypot(x - last.x, y - last.y) < 18) return;
      trailPts = [...trailPts.filter((p) => time - p.t < TRAIL_LIFE).slice(1 - TRAIL), { x, y, t: time }];
    };
    const onDown = (e: PointerEvent) => {
      const { x, y } = local(e);
      spawn(x, y);
    };

    let raf = 0, running = false, lastNow = 0, lastDraw = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      time += Math.min(64, now - lastNow);
      lastNow = now;
      if (now - lastDraw < FRAME_MS) return;
      lastDraw = now;
      draw(true);
    };
    const start = () => {
      if (running || reduce || document.hidden) return;
      running = true;
      lastNow = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => { cancelAnimationFrame(raf); running = false; };
    const onVis = () => { if (document.hidden) stop(); else start(); };

    resize(true);
    draw();
    const observer = new ResizeObserver(() => { resize(false); draw(); });
    observer.observe(container);
    const offTheme = onThemeChange(() => { colorKey = ""; draw(); });
    document.addEventListener("visibilitychange", onVis);
    if (!reduce) {
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
    }
    start();

    return () => {
      stop();
      observer.disconnect();
      offTheme();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-slot="glyph-background"
      className="glyph-bg pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}

export default GlyphBackground;