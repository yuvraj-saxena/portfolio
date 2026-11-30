import type { EntityType } from "@/content/glossapiDemo";

// Full class strings so Tailwind can see them.
export const entityStyle: Record<
  EntityType,
  { hl: string; mask: string; stroke: string; fill: string; dot: string }
> = {
  PERSON:   { hl: "bg-signal/30",  mask: "bg-signal text-ink",  stroke: "stroke-signal", fill: "fill-signal", dot: "bg-signal" },
  ORG:      { hl: "bg-acid/60",    mask: "bg-acid text-ink",    stroke: "stroke-acid",   fill: "fill-acid",   dot: "bg-acid" },
  LOCATION: { hl: "bg-ink/10",     mask: "bg-ink text-paper",   stroke: "stroke-paper",  fill: "fill-paper",  dot: "bg-paper" },
  EMAIL:    { hl: "bg-violet/25",  mask: "bg-violet text-bone", stroke: "stroke-violet", fill: "fill-violet", dot: "bg-violet" },
  PHONE:    { hl: "bg-oxblood/20", mask: "bg-oxblood text-bone", stroke: "stroke-ash",   fill: "fill-ash",    dot: "bg-oxblood" },
};