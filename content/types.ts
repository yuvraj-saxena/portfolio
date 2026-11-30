export type Project = {
  id: string;
  index: string;
  title: string;
  category: string;
  summary: string;
  features: string[];
  stack: string[];
  /** Only real, supplied numbers. Never estimate. */
  metrics: { label: string; value: string }[];
  /** Metrics the project is evaluated with, when values are not supplied. */
  evaluatedWith?: string[];
  github: string | null;
  liveUrl: string | null;
  visualDirection: string;
  /** Anything deliberately NOT claimed (e.g. accuracy not published). */
  caveat?: string;
};

export type SkillCategory =
  | "programming" | "ai-ml" | "data" | "frontend" | "backend" | "systems" | "tools" | "concept";

export type SkillNode = { id: string; label: string; category: SkillCategory };
export type SkillChain = { id: string; label: string; path: string[] };

export type Experience = {
  id: string;
  org: string;
  role: string;
  period: string;
  summary: string;
  stack: string[];
  work: string[];
  metrics: { label: string; value: string }[];
};

export type ArchiveEntry = {
  id: string;
  theme: string;
  kind: "influence" | "interest" | "future-entry";
  title: string;
  note?: string;
};

export type Achievement = {
  id: string;
  group: "leadership" | "hackathon" | "certification" | "programme";
  title: string;
  detail?: string;
};

export type ContactLink = { id: string; label: string; href: string; display: string };
