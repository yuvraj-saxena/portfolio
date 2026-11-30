export type EntityType = "PERSON" | "ORG" | "LOCATION" | "EMAIL" | "PHONE";
export type Entity = { id: string; text: string; type: EntityType };
export type DemoSegment = string | Entity;

/**
 * ILLUSTRATIVE SAMPLE. Synthetic text written for this portfolio demo.
 * It is not output from the GlossAPI project and implies no accuracy.
 */
export const demoSegments: DemoSegment[] = [
  "Hi team, please send the signed agreement to ",
  { id: "p1", text: "Asha Verma", type: "PERSON" },
  " at ",
  { id: "o1", text: "Northwind Labs", type: "ORG" },
  " in ",
  { id: "l1", text: "Pune", type: "LOCATION" },
  ". She can be reached at ",
  { id: "e1", text: "asha.verma@example.com", type: "EMAIL" },
  " or on ",
  { id: "ph1", text: "+91 90000 00000", type: "PHONE" },
  ".",
];

export const demoEntities = demoSegments.filter((s): s is Entity => typeof s !== "string");

/** Illustrative relationships between the sample's entities. */
export const demoLinks: [string, string][] = [
  ["p1", "e1"], ["p1", "ph1"], ["p1", "o1"], ["o1", "l1"],
];

export const demoPositions: Record<string, { x: number; y: number }> = {
  p1: { x: 210, y: 120 },
  o1: { x: 90, y: 60 },
  l1: { x: 60, y: 195 },
  e1: { x: 345, y: 55 },
  ph1: { x: 345, y: 190 },
};