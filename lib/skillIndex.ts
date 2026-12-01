import { skillNodes, skillChains, categoryLabels } from "../content";
import type { SkillCategory, SkillNode } from "../content";

export const hubId = (c: string) => `hub:${c}`;
export const isHub = (id: string) => id.startsWith("hub:");
export const edgeKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

const idByLabel = new Map(skillNodes.map((n) => [n.label, n.id]));
export const nodeById = new Map<string, SkillNode>(skillNodes.map((n) => [n.id, n]));
export const categories = Object.keys(categoryLabels) as SkillCategory[];

export type Chain = { id: string; label: string; path: string[]; nodeIds: string[] };
export const chains: Chain[] = skillChains.map((c) => ({
  id: c.id,
  label: c.label,
  path: c.path,
  nodeIds: c.path.map((label) => {
    const id = idByLabel.get(label);
    if (!id) throw new Error(`Chain "${c.id}" names unknown skill: ${label}`);
    return id;
  }),
}));

/** Keyboard order: each category hub, then its skills. Connecting ideas last. */
export const orderedIds: string[] = [
  ...categories
    .filter((c) => c !== "concept")
    .flatMap((c) => [hubId(c), ...skillNodes.filter((n) => n.category === c).map((n) => n.id)]),
  ...skillNodes.filter((n) => n.category === "concept").map((n) => n.id),
];

export type Focus = { kind: "node"; id: string } | { kind: "chain"; id: string } | null;

export type Resolved = {
  nodes: Set<string>;
  edges: Set<string>;
  primary: string | null;
  summary: string;
};

/** What lights up for a given selection, plus a plain-text description of it. */
export function resolveFocus(f: Focus): Resolved {
  const nodes = new Set<string>();
  const edges = new Set<string>();

  if (!f) {
    return {
      nodes, edges, primary: null,
      summary: "Select a skill, a category or a chain to see how things connect.",
    };
  }

  if (f.kind === "chain") {
    const c = chains.find((x) => x.id === f.id);
    if (!c) return { nodes, edges, primary: null, summary: "" };
    c.nodeIds.forEach((id, i) => {
      nodes.add(id);
      if (i > 0) edges.add(edgeKey(c.nodeIds[i - 1], id));
    });
    return { nodes, edges, primary: null, summary: `${c.label}: ${c.path.join(" → ")}.` };
  }

  if (isHub(f.id)) {
    const cat = f.id.slice(4) as SkillCategory;
    const members = skillNodes.filter((n) => n.category === cat);
    nodes.add(f.id);
    members.forEach((m) => { nodes.add(m.id); edges.add(edgeKey(f.id, m.id)); });
    return {
      nodes, edges, primary: f.id,
      summary: `${categoryLabels[cat]}: ${members.map((m) => m.label).join(", ")}.`,
    };
  }

  const n = nodeById.get(f.id);
  if (!n) return { nodes, edges, primary: null, summary: "" };
  nodes.add(n.id);
  const own = chains.filter((c) => c.nodeIds.includes(n.id));
  own.forEach((c) =>
    c.nodeIds.forEach((id, i) => {
      nodes.add(id);
      if (i > 0) edges.add(edgeKey(c.nodeIds[i - 1], id));
    }),
  );
  if (n.category !== "concept") {
    nodes.add(hubId(n.category));
    edges.add(edgeKey(hubId(n.category), n.id));
  }
  const where = n.category === "concept" ? "connecting idea" : categoryLabels[n.category];
  const chainText = own.length
    ? `Part of: ${own.map((c) => `${c.label} (${c.path.join(" → ")})`).join("; ")}.`
    : "Not part of a dependency chain.";
  return { nodes, edges, primary: n.id, summary: `${n.label} · ${where}. ${chainText}` };
}