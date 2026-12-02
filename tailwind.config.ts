import type { Config } from "tailwindcss";

/**
 * DESIGN TOKENS
 * Primary:   ink / paper         (structure)
 * Secondary: oxblood             (rebellion, main accent)
 * Accents:   signal, acid        (annotation, warnings, highlights)
 * Rare:      violet              (one moment per screen at most)
 */

const c = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./content/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: c("ink"),
        charcoal: c("charcoal"),
        graphite: c("graphite"),
        ash: c("ash"),
        paper: c("paper"),
        bone: c("bone"),
        oxblood: c("oxblood"),
        blood: c("blood"),
        signal: c("signal"),
        acid: c("acid"),
        violet: c("violet"),
        phosphor: c("phosphor"),
      },
      fontFamily: {
        grotesk: ['"Archivo Variable"', "Helvetica Neue", "Arial", "sans-serif"],
        serif: ['"Instrument Serif"', "Georgia", "serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "Menlo", "monospace"],
      },
      fontSize: {
        "mega": ["clamp(4rem, 14vw, 14rem)", { lineHeight: "0.82", letterSpacing: "-0.04em" }],
        "display": ["clamp(2.5rem, 7vw, 7rem)", { lineHeight: "0.9", letterSpacing: "-0.03em" }],
        "meta": ["0.6875rem", { lineHeight: "1.4", letterSpacing: "0.08em" }],
      },
      spacing: { gutter: "clamp(1rem, 3vw, 2.5rem)" },
      gridTemplateColumns: { zine: "repeat(12, minmax(0, 1fr))" },
    },
  },
  plugins: [],
};
export default config;
