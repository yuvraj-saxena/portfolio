import type { ArchiveEntry } from "./types";

/**
 * No essays, reviews or quotations are written here. "future-entry" items
 * are slots for real writing, and must render as visibly marked placeholders.
 */
export const archive: ArchiveEntry[] = [
  { id: "nietzsche", theme: "Philosophy", kind: "influence", title: "Friedrich Nietzsche" },
  { id: "marcus-aurelius", theme: "Philosophy", kind: "influence", title: "Marcus Aurelius" },
  { id: "machiavelli", theme: "Strategy", kind: "influence", title: "Niccolò Machiavelli" },
  { id: "musashi", theme: "Martial arts", kind: "influence", title: "Miyamoto Musashi" },
  { id: "greene", theme: "Human behaviour", kind: "influence", title: "Robert Greene" },
  { id: "i-philosophy", theme: "Philosophy", kind: "interest", title: "Philosophy" },
  { id: "i-behaviour", theme: "Human behaviour", kind: "interest", title: "Human behaviour" },
  { id: "i-strategy", theme: "Strategy", kind: "interest", title: "Strategy and decision-making" },
  { id: "i-combat", theme: "Martial arts", kind: "interest", title: "Martial arts and combat sports" },
  { id: "i-music", theme: "Music", kind: "interest", title: "Alternative rock and metal" },
  { id: "i-cp", theme: "Competition", kind: "interest", title: "Competitive programming" },
  { id: "i-art", theme: "Art", kind: "interest", title: "Art and experimentation" },
  { id: "f-1", theme: "Philosophy", kind: "future-entry", title: "Entry 001", note: "Awaiting real writing" },
  { id: "f-2", theme: "Strategy", kind: "future-entry", title: "Entry 002", note: "Awaiting real writing" },
  { id: "f-3", theme: "Martial arts", kind: "future-entry", title: "Entry 003", note: "Awaiting real writing" },
  { id: "f-4", theme: "Music", kind: "future-entry", title: "Entry 004", note: "Awaiting real writing" },
];
