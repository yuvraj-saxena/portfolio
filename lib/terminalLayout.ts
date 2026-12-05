import { skillNodes } from "../content";
import { categories, chains, hubId } from "./skillIndex";

export const BORDER_MS = 220;  // a border "types" out over this long
export const CELL_MS = 45;     // gap between cells appearing
export const ROW_GAP = 160;    // wrapped rows of one strip start this far apart
export const STRIP_GAP = 260;  // strips start staggered, so they overlap
export const PRELUDE_MS = 450; // the first command line
export const CHAIN_MS = 220;   // each dependency-chain line

export type Cell = { id: string; label: string };
export type Row = { cells: Cell[]; border: string; start: number; dur: number };
export type Strip = { cat: string; title: string; hub: string | null; rows: Row[]; start: number; end: number };

/** "+=====+===+" sized exactly to the cells below it (monospace). */
export const borderOf = (cells: Cell[]) => "+" + cells.map((c) => "=".repeat(c.label.length + 2) + "+").join("");

/** Greedy line-fill: a cell " label |" takes label.length + 3 characters. */
export function pack(items: Cell[], cols: number): Cell[][] {
  const rows: Cell[][] = [];
  let cur: Cell[] = [];
  let used = 1; // the leading "|"
  for (const it of items) {
    const w = it.label.length + 3;
    if (cur.length && used + w > cols) { rows.push(cur); cur = []; used = 1; }
    cur.push(it);
    used += w;
  }
  if (cur.length) rows.push(cur);
  return rows;
}

export function buildSchedule(cols: number) {
  let cursor = PRELUDE_MS;
  const strips: Strip[] = categories.map((cat) => {
    const items = skillNodes.filter((n) => n.category === cat).map((n) => ({ id: n.id, label: n.label }));
    const rows: Row[] = pack(items, cols).map((cells, r) => ({
      cells,
      border: borderOf(cells),
      start: cursor + r * ROW_GAP,
      dur: BORDER_MS * 2 + cells.length * CELL_MS,
    }));
    const strip: Strip = {
      cat,
      title: cat === "concept" ? "connecting ideas" : cat.replace("ai-ml", "ai / ml"),
      hub: cat === "concept" ? null : hubId(cat),
      rows,
      start: cursor,
      end: Math.max(...rows.map((r) => r.start + r.dur)),
    };
    cursor += STRIP_GAP;
    return strip;
  });
  const chainsStart = Math.max(...strips.map((s) => s.end)) - 150;
  const total = chainsStart + (chains.length + 2) * CHAIN_MS + 200;
  return { strips, chainsStart, total };
}