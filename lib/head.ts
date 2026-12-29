/** Baked head mesh (see public/models/alexander.bin) and a tiny software rasterizer for the ASCII look. */
export type HeadMesh = {
  count: number;
  pos: Float32Array; // xyz, normalised so y is in [-1, 1]
  nor: Float32Array; // xyz
  uv: Float32Array;  // uv in [0, 1], glTF convention (origin top-left)
  lum: Float32Array; // 0..1 brightness of the texture at each vertex
  idx: Uint16Array | Uint32Array;  // 3 per triangle
};

/** Shared by the WebGL and ASCII renderers so both are lit and framed the same way. */
export const LIGHT: [number, number, number] = (() => {
  const v = [-0.5, 0.7, 0.8];
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
})();
export const DIST = 3.2; // camera distance, in model units
export const FIT = 0.9;  // fraction of the canvas height the head fills

export function parseHead(buf: ArrayBuffer): HeadMesh {
  const dv = new DataView(buf);
  const magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (magic !== "HEAD") throw new Error("Not a head file");
  const n = dv.getUint32(8, true);
  const m = dv.getUint32(12, true);
  let o = 40;
  const q = new Int16Array(buf, o, n * 3); o += n * 6;
  const u = new Uint16Array(buf, o, n * 2); o += n * 4;
  const idx = new Uint16Array(buf, o, m); o += m * 2;
  const nq = new Int8Array(buf, o, n * 3); o += n * 3;
  const l = new Uint8Array(buf, o, n);

  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2), lum = new Float32Array(n);
  for (let i = 0; i < n * 3; i++) pos[i] = q[i] / 32767;
  for (let i = 0; i < n; i++) {
    const x = nq[i * 3], y = nq[i * 3 + 1], z = nq[i * 3 + 2];
    const len = Math.hypot(x, y, z) || 1;
    nor[i * 3] = x / len; nor[i * 3 + 1] = y / len; nor[i * 3 + 2] = z / len;
  }
  for (let i = 0; i < n * 2; i++) uv[i] = u[i] / 65535;
  for (let i = 0; i < n; i++) lum[i] = l[i] / 255;
  return { count: n, pos, nor, uv, lum, idx };
}

export type Raster = {
  cols: number; rows: number;
  bright: Float32Array; // -1 where empty
  depth: Float32Array;
  sx: Float32Array; sy: Float32Array; sz: Float32Array; vb: Float32Array;
};

export function makeRaster(mesh: HeadMesh, cols: number, rows: number): Raster {
  return {
    cols, rows,
    bright: new Float32Array(cols * rows), depth: new Float32Array(cols * rows),
    sx: new Float32Array(mesh.count), sy: new Float32Array(mesh.count),
    sz: new Float32Array(mesh.count), vb: new Float32Array(mesh.count),
  };
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Rasterise the head into a cols x rows grid of brightness values (z-buffered, back faces culled). */
export function rasterAscii(mesh: HeadMesh, r: Raster, cellW: number, cellH: number, angle: number, bob: number) {
  const { pos, nor, lum, idx, count } = mesh;
  const { cols, rows, bright, depth, sx, sy, sz, vb } = r;
  const c = Math.cos(angle), s = Math.sin(angle);
  const W = cols * cellW, H = rows * cellH;
  const scale = (H * FIT) / 2, cx = W / 2, cy = H / 2;
  const [Lx, Ly, Lz] = LIGHT;

  for (let i = 0; i < count; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const zr = -s * x + c * z;
    const persp = DIST / (DIST - zr);
    sx[i] = (cx + (c * x + s * z) * persp * scale) / cellW;
    sy[i] = (cy - (y + bob) * persp * scale) / cellH;
    sz[i] = zr;
    const nx = c * nor[i * 3] + s * nor[i * 3 + 2];
    const nz = -s * nor[i * 3] + c * nor[i * 3 + 2];
    const diff = Math.max(nx * Lx + nor[i * 3 + 1] * Ly + nz * Lz, 0);
    const rim = Math.pow(Math.max(0, 1 - Math.max(nz, 0)), 2.2);
    const b = (0.05 + 0.95 * diff) * (0.4 + 0.85 * lum[i]) + 0.15 * rim;
    vb[i] = Math.min(1, b * smooth(-1, -0.55, y)); // fades out toward the cut at the neck
  }

  bright.fill(-1);
  depth.fill(-Infinity);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], d = idx[t + 2];
    const x0 = sx[a], y0 = sy[a], x1 = sx[b], y1 = sy[b], x2 = sx[d], y2 = sy[d];
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (area >= 0) continue; // back face
    const minx = Math.max(0, Math.floor(Math.min(x0, x1, x2)));
    const maxx = Math.min(cols - 1, Math.floor(Math.max(x0, x1, x2)));
    const miny = Math.max(0, Math.floor(Math.min(y0, y1, y2)));
    const maxy = Math.min(rows - 1, Math.floor(Math.max(y0, y1, y2)));
    if (maxx < minx || maxy < miny) continue;
    const inv = 1 / area;
    for (let yy = miny; yy <= maxy; yy++) {
      const py = yy + 0.5;
      for (let xx = minx; xx <= maxx; xx++) {
        const px = xx + 0.5;
        const w0 = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) * inv;
        const w1 = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) * inv;
        const w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w0 * sz[a] + w1 * sz[b] + w2 * sz[d];
        const k = yy * cols + xx;
        if (z <= depth[k]) continue;
        depth[k] = z;
        bright[k] = w0 * vb[a] + w1 * vb[b] + w2 * vb[d];
      }
    }
  }
}

/** Stretches brightness so the face has contrast in a limited character ramp. */
export const toneMap = (b: number) => Math.pow(Math.min(1, Math.max(0, (b - 0.05) / 0.9)), 1.15);