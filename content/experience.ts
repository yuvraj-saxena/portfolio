import type { Experience } from "./types";

export const experience: Experience[] = [
  {
    id: "kiit-ecell",
    org: "KIIT E-Cell",
    role: "Associate, Technical Team",
    period: "October 2026 – Present",
    summary:
      "Developed the Loki-themed PCR recruitment page for KIIT E-Cell's multi-domain recruitment website.",
    stack: ["Next.js", "React", "TypeScript", "Three.js", "GLSL", "GSAP", "Tailwind CSS"],
    work: [
      "Implemented a cinematic scroll-driven hero experience.",
      "Developed interactive WebGL experiences using Three.js and GLSL.",
      "Created GPU-driven visual effects and cursor-reactive backgrounds.",
      "Implemented custom shader-based effects.",
      "Optimised rendering through lazy loading, half-resolution rendering, off-screen animation pausing and reduced-motion support.",
      "Compressed a 3D model from 1.9 MB to 275 KB, an approximately 85% reduction.",
      "Worked with feature branches, pull requests, merge-conflict resolution and cross-device release testing.",
    ],
    metrics: [{ label: "3D model size", value: "1.9 MB → 275 KB (~85%)" }],
  },
];
