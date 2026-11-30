import type { SkillCategory, SkillChain, SkillNode } from "./types";

export const categoryLabels: Record<SkillCategory, string> = {
  programming: "Programming",
  "ai-ml": "AI / ML",
  data: "Data",
  frontend: "Frontend",
  backend: "Backend",
  systems: "Systems",
  tools: "Tools",
  concept: "Concept",
};

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9+#]+/g, "-").replace(/^-|-$/g, "");

const byCategory: Record<Exclude<SkillCategory, "concept">, string[]> = {
  programming: ["Python", "C", "C++", "Java", "JavaScript", "TypeScript", "SQL"],
  "ai-ml": [
    "PyTorch", "Scikit-Learn", "Hugging Face Transformers", "GLiNER", "NLP", "NER",
    "Feature Engineering", "Model Evaluation", "Predictive Modelling",
  ],
  data: ["Pandas", "NumPy", "Requests", "BeautifulSoup", "JSON", "CSV"],
  frontend: ["React", "Next.js", "Tailwind CSS", "Three.js", "GSAP", "GLSL"],
  backend: ["REST APIs", "PostgreSQL", "Supabase", "Firebase", "MongoDB"],
  systems: ["Linux", "TCP/IP", "Socket Programming", "Client-Server Architecture"],
  tools: ["Git", "GitHub", "VS Code", "Streamlit", "Google Cloud", "Vercel"],
};

// Connective ideas used only to join chains. Not claimed as skills.
const concepts = ["Data Processing", "Machine Learning", "Interactive Applications"];

// TypeScript appears under Programming and Frontend in the brief; keep it once.
export const skillNodes: SkillNode[] = [
  ...(Object.entries(byCategory) as [Exclude<SkillCategory, "concept">, string[]][]).flatMap(
    ([category, labels]) => labels.map((label) => ({ id: slug(label), label, category })),
  ),
  ...concepts.map((label) => ({ id: slug(label), label, category: "concept" as const })),
];

export const skillChains: SkillChain[] = [
  {
    id: "ml-pipeline",
    label: "Data to model",
    path: ["Python", "Data Processing", "Feature Engineering", "Machine Learning", "Model Evaluation"],
  },
  {
    id: "network-stack",
    label: "Down to the wire",
    path: ["C", "Socket Programming", "TCP/IP", "Client-Server Architecture"],
  },
  {
    id: "web-stack",
    label: "Up to the browser",
    path: ["React", "Next.js", "TypeScript", "Interactive Applications"],
  },
];

const ids = new Set(skillNodes.map((n) => n.id));

/** Edges are derived from chains, and fail loudly if a chain names an unknown node. */
export const skillEdges = skillChains.flatMap((chain) =>
  chain.path.slice(0, -1).map((from, i) => {
    const a = slug(from);
    const b = slug(chain.path[i + 1]);
    if (!ids.has(a) || !ids.has(b)) {
      throw new Error(`Skill chain "${chain.id}" references unknown node: ${from} -> ${chain.path[i + 1]}`);
    }
    return { from: a, to: b, chain: chain.id };
  }),
);
