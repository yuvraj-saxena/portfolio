export const PALETTE_KEYS = [
  "ink", "charcoal", "graphite", "ash", "paper", "bone",
  "oxblood", "blood", "signal", "acid", "violet", "phosphor",
] as const;
export type Palette = Record<(typeof PALETTE_KEYS)[number], string>;
export type Theme = "clean" | "crt";

/** Current theme colours as "r,g,b" strings, for canvas drawing. Client only. */
export function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  const out = {} as Palette;
  for (const k of PALETTE_KEYS) {
    out[k] = cs.getPropertyValue(`--c-${k}`).trim().split(/\s+/).join(",");
  }
  return out;
}

export const getTheme = (): Theme =>
  document.documentElement.dataset.theme === "crt" ? "crt" : "clean";

export function setTheme(t: Theme) {
  if (t === "crt") document.documentElement.dataset.theme = "crt";
  else delete document.documentElement.dataset.theme;
  try { localStorage.setItem("theme", t); } catch { /* storage unavailable */ }
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", t === "crt" ? "#020804" : "#0b0b0a");
  window.dispatchEvent(new Event("theme-change"));
}

export const toggleTheme = () => setTheme(getTheme() === "crt" ? "clean" : "crt");

export function onThemeChange(cb: () => void) {
  window.addEventListener("theme-change", cb);
  return () => window.removeEventListener("theme-change", cb);
}