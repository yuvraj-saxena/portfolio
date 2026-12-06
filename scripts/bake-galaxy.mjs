#!/usr/bin/env node
// Bakes a glTF/GLB point-cloud (POSITION + COLOR_0, mode 0) into the same kind of
// compact binary lib/head.ts already reads for the Alexander bust.
//
//   node scripts/bake-galaxy.mjs need_some_space.glb public/models/galaxy.bin 15000
//
import { readFileSync, writeFileSync } from "node:fs";

const [, , inPath, outPath, targetArg, seedArg] = process.argv;
if (!inPath || !outPath) {
  console.error("usage: node bake-galaxy.mjs <input.glb> <output.bin> [targetCount] [seed]");
  process.exit(1);
}
const TARGET = targetArg ? parseInt(targetArg, 10) : 15000;
const SEED = seedArg ? parseInt(seedArg, 10) : 1337;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const data = readFileSync(inPath);
const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
if (dv.getUint32(0, true) !== 0x46546c67) throw new Error("Not a .glb file");

let offset = 12, json = null, bin = null;
while (offset < data.length) {
  const chunkLen = dv.getUint32(offset, true);
  const chunkType = dv.getUint32(offset + 4, true);
  const chunkStart = offset + 8;
  if (chunkType === 0x4e4f534a) json = JSON.parse(data.toString("utf8", chunkStart, chunkStart + chunkLen));
  else if (chunkType === 0x004e4942) bin = data.subarray(chunkStart, chunkStart + chunkLen);
  offset = chunkStart + chunkLen;
}
if (!json || !bin) throw new Error("Missing JSON or BIN chunk");

const prim = json.meshes?.[0]?.primitives?.[0];
if (!prim || prim.attributes.POSITION === undefined) throw new Error("No POSITION attribute found");
const posAccIdx = prim.attributes.POSITION;
const colAccIdx = prim.attributes.COLOR_0;

function readAccessor(idx) {
  const acc = json.accessors[idx];
  const bv = json.bufferViews[acc.bufferView];
  const compCount = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[acc.type];
  const elByteLen = compCount * 4; // componentType 5126 = FLOAT, assumed here
  const stride = bv.byteStride || elByteLen;
  const base = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const out = new Float32Array(acc.count * compCount);
  const bdv = new DataView(bin.buffer, bin.byteOffset + base, bin.byteLength - base);
  for (let i = 0; i < acc.count; i++) {
    for (let c = 0; c < compCount; c++) {
      out[i * compCount + c] = bdv.getFloat32(i * stride + c * 4, true);
    }
  }
  return { data: out, compCount, count: acc.count };
}

const posAcc = readAccessor(posAccIdx);
const colAcc = colAccIdx !== undefined ? readAccessor(colAccIdx) : null;
const srcCount = posAcc.count;
console.log(`source points: ${srcCount}, target: ${Math.min(TARGET, srcCount)}`);

// Bounding box -> uniform centre + scale, normalised to roughly [-1, 1].
let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < srcCount; i++) {
  for (let c = 0; c < 3; c++) {
    const v = posAcc.data[i * 3 + c];
    if (v < min[c]) min[c] = v;
    if (v > max[c]) max[c] = v;
  }
}
const center = [0, 1, 2].map((c) => (min[c] + max[c]) / 2);
const extent = Math.max(...[0, 1, 2].map((c) => max[c] - min[c]));
const scale = (2 / extent) * 0.98;

// Deterministic subsample without replacement (seeded, so re-runs reproduce the file).
const rand = mulberry32(SEED);
const keep = Math.min(TARGET, srcCount);
const order = Array.from({ length: srcCount }, (_, i) => i);
for (let i = order.length - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [order[i], order[j]] = [order[j], order[i]];
}
const picked = order.slice(0, keep).sort((a, b) => a - b);

const posOut = new Int16Array(keep * 3);
const colOut = new Uint8Array(keep * 3);
picked.forEach((srcI, i) => {
  for (let c = 0; c < 3; c++) {
    const n = (posAcc.data[srcI * 3 + c] - center[c]) * scale;
    posOut[i * 3 + c] = Math.max(-32767, Math.min(32767, Math.round(n * 32767)));
  }
  if (colAcc) {
    for (let c = 0; c < 3; c++) {
      const v = colAcc.data[srcI * colAcc.compCount + c];
      colOut[i * 3 + c] = Math.max(0, Math.min(255, Math.round(v * 255)));
    }
  } else {
    colOut[i * 3] = colOut[i * 3 + 1] = colOut[i * 3 + 2] = 200;
  }
});

const header = Buffer.alloc(16);
header.write("GLXY", 0, "ascii");
header.writeUInt32LE(1, 4);
header.writeUInt32LE(keep, 8);
header.writeUInt32LE(0, 12);

const out = Buffer.concat([header, Buffer.from(posOut.buffer), Buffer.from(colOut.buffer)]);
writeFileSync(outPath, out);
console.log(`wrote ${outPath}: ${out.length} bytes (${(out.length / 1024).toFixed(1)} KB) for ${keep} points`);