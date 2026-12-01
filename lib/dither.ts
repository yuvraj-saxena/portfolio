/** 8x8 Bayer matrix, built recursively. Ordered dithering: a pixel is "on" when density > threshold. */
const M: number[][] = (() => {
  let m = [[0, 2], [3, 1]];
  for (let n = 2; n < 8; n *= 2) {
    const next = Array.from({ length: n * 2 }, () => Array<number>(n * 2).fill(0));
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const v = m[y][x] * 4;
        next[y][x] = v;
        next[y][x + n] = v + 2;
        next[y + n][x] = v + 3;
        next[y + n][x + n] = v + 1;
      }
    }
    m = next;
  }
  return m;
})();

/** Threshold in (0, 1) for pixel (x, y). */
export const bayer = (x: number, y: number) => (M[y & 7][x & 7] + 0.5) / 64;