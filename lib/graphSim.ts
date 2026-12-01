import { skillNodes, skillEdges, categoryLabels } from "../content";

export type SimNode = {
  id: string; category: string;
  x: number; y: number; vx: number; vy: number;
  size: number; label: string; hub: boolean; hot: number;
};
export type SimEdge = { a: number; b: number; chain: boolean };
/** "hero" pushes the cluster right (text sits left); "centered" fills the canvas. */
export type SimLayout = "hero" | "centered";
export type Sim = {
  nodes: SimNode[]; edges: SimEdge[];
  w: number; h: number; order: number;
  mouse: { x: number; y: number };
  layout: SimLayout;
};

/** One hub per skill category, one node per skill, chains as strong edges. */
export function createSim(w: number, h: number, layout: SimLayout = "hero"): Sim {
  const nodes: SimNode[] = [];
  const edges: SimEdge[] = [];
  const hubs = new Map<string, number>();
  const idx = new Map<string, number>();
  const blank = { x: 0, y: 0, vx: 0, vy: 0, hot: 0 };

  (Object.keys(categoryLabels) as (keyof typeof categoryLabels)[])
    .filter((c) => c !== "concept")
    .forEach((c) => {
      hubs.set(c, nodes.length);
      nodes.push({ ...blank, id: `hub:${c}`, category: c, size: 7, label: categoryLabels[c], hub: true });
    });

  skillNodes.forEach((n) => {
    idx.set(n.id, nodes.length);
    nodes.push({
      ...blank, id: n.id, category: n.category,
      size: n.category === "concept" ? 5 : 3, label: n.label, hub: false,
    });
    const hub = hubs.get(n.category);
    if (hub !== undefined) edges.push({ a: hub, b: nodes.length - 1, chain: false });
  });
  skillEdges.forEach((e) => {
    edges.push({ a: idx.get(e.from)!, b: idx.get(e.to)!, chain: true });
  });

  const sim: Sim = { nodes, edges, w, h, order: 0, mouse: { x: -9999, y: -9999 }, layout };
  scatter(sim);
  return sim;
}

export function scatter(sim: Sim) {
  sim.nodes.forEach((n) => {
    n.x = Math.random() * sim.w;
    n.y = Math.random() * sim.h;
    n.vx = n.vy = 0;
  });
}

/** Chaos -> structure. `order` 0 is noisy and loose; 1 is settled. */
export function step(sim: Sim) {
  const { nodes, edges, w, h, order, mouse, layout } = sim;
  const s = Math.sqrt(w * h) / 820;
  const hero = layout === "hero";
  const cx = hero && w > 800 ? w * 0.68 : w * 0.5;
  const cy = hero ? (w > 800 ? h * 0.5 : h * 0.36) : h * 0.5;
  const rep = 3200 * s * s;
  const k = 0.004 + 0.03 * order;
  const gravity = 0.0008 + 0.0045 * order;
  const noise = (1 - order) * 0.9;
  const reach2 = (260 * s) ** 2;
  const R = 150;

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j];
      const dx = a.x - b.x, dy = a.y - b.y;
      const d2 = dx * dx + dy * dy + 80;
      if (d2 > reach2) continue;
      const d = Math.sqrt(d2);
      const f = rep / d2;
      const fx = (dx / d) * f, fy = (dy / d) * f;
      a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy;
    }
  }
  for (const e of edges) {
    const a = nodes[e.a], b = nodes[e.b];
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.sqrt(dx * dx + dy * dy) + 0.01;
    const f = k * (d - (e.chain ? 48 : 78) * s);
    const fx = (dx / d) * f, fy = (dy / d) * f;
    a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy;
  }
  for (const n of nodes) {
    n.vx += (cx - n.x) * gravity + (Math.random() - 0.5) * noise;
    n.vy += (cy - n.y) * gravity + (Math.random() - 0.5) * noise;

    const mx = n.x - mouse.x, my = n.y - mouse.y;
    const md = Math.sqrt(mx * mx + my * my);
    if (md < R) {
      const f = (1 - md / R) * 1.6;
      n.vx += (mx / (md + 0.01)) * f;
      n.vy += (my / (md + 0.01)) * f;
      n.hot = 1;
    } else n.hot *= 0.94;

    n.vx *= 0.85; n.vy *= 0.85;
    const sp = Math.hypot(n.vx, n.vy);
    if (sp > 12) { n.vx = (n.vx / sp) * 12; n.vy = (n.vy / sp) * 12; }
    n.x = Math.min(w - 8, Math.max(8, n.x + n.vx));
    n.y = Math.min(h - 8, Math.max(8, n.y + n.vy));
  }
}