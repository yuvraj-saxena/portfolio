/** Baked point cloud (see public/models/galaxy.bin and scripts/bake-galaxy.mjs). */
export type GalaxyMesh = {
  count: number;
  pos: Int16Array; // xyz, quantised. Upload with gl.SHORT + normalized:true — the GPU
                    // maps this to [-1, 1] for free, no JS-side dequant loop needed.
  col: Uint8Array;  // rgb, quantised. Upload with gl.UNSIGNED_BYTE + normalized:true.
};

const HEADER_BYTES = 16;

export function parseGalaxy(buf: ArrayBuffer): GalaxyMesh {
  const dv = new DataView(buf);
  const magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (magic !== "GLXY") throw new Error("Not a galaxy file");
  const count = dv.getUint32(8, true);
  const posBytes = count * 3 * 2;
  const pos = new Int16Array(buf, HEADER_BYTES, count * 3);
  const col = new Uint8Array(buf, HEADER_BYTES + posBytes, count * 3);
  return { count, pos, col };
}