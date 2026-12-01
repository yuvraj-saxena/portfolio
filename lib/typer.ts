/** Pure typing state machine: which character comes next, and where it goes. */
export type TyperState = { li: number; ci: number; row: number; col: number };
export type TyperEvent =
  | { type: "char"; ch: string; row: number; col: number }
  | { type: "newline"; scroll: boolean; blank: boolean };

export const initialTyper = (): TyperState => ({ li: 0, ci: 0, row: 0, col: 0 });

function newline(s: TyperState, rows: number, wrap: boolean, blank: boolean): TyperEvent {
  if (!wrap) { s.li++; s.ci = 0; }
  s.col = 0;
  let scroll = false;
  if (s.row < rows - 1) s.row++;
  else scroll = true;
  return { type: "newline", scroll, blank };
}

/** Advance by one step. `rows` x `cols` is the visible grid. */
export function stepTyper(s: TyperState, lines: string[], rows: number, cols: number): TyperEvent {
  const line = lines[s.li % lines.length];
  if (s.ci >= line.length) return newline(s, rows, false, line.length === 0);
  if (s.col >= cols) return newline(s, rows, true, false);
  const ch = line[s.ci++];
  const ev: TyperEvent = { type: "char", ch, row: s.row, col: s.col };
  s.col++;
  return ev;
}