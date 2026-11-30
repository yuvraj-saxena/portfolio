# Yuvraj Saxena — A Mind Under Construction

Phase 1: foundation. Next.js (App Router) + TypeScript + Tailwind v3.

## Run
```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck && npm run lint && npm run build
```

## Structure
- `tailwind.config.ts` — design tokens (colours, three font roles, type scale, spacing).
- `app/globals.css` — grain overlay, focus ring, reduced-motion baseline.
- `content/` — the only source of facts. Types in `types.ts`.
  - Missing data is `null` and must render via `<Placeholder />`.
  - `skills.ts` derives graph edges from `skillChains` and throws if a chain names an unknown node.
- `components/Placeholder.tsx` — marked stand-in for absent data.
- `app/page.tsx` — temporary token showcase. Replaced in Phase 2.

## Rules carried into later phases
No invented metrics, URLs, screenshots, quotes or experience. UFC accuracy, TCP repo URL
and GlossAPI scores are intentionally absent.

Fonts are self-hosted via `@fontsource` (Archivo, Instrument Serif, JetBrains Mono).
