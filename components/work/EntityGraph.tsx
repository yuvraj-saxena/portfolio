"use client";
import { demoEntities, demoLinks, demoPositions } from "@/content/glossapiDemo";
import { entityStyle } from "./entityStyle";

type Props = {
  active: string | null;
  masked: string[];
  onActive: (id: string | null) => void;
};

/** Illustrative graph of how the sample's entities relate. Linked to the document. */
export function EntityGraph({ active, masked, onActive }: Props) {
  return (
    <svg
      viewBox="0 0 420 260"
      role="img"
      aria-label="Illustrative graph linking the entities in the sample document"
      className="h-auto w-full"
    >
      {demoLinks.map(([a, b]) => {
        const pa = demoPositions[a], pb = demoPositions[b];
        const hot = active === a || active === b;
        return (
          <line
            key={a + b}
            x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y}
            strokeWidth={hot ? 2 : 1}
            className={`transition-colors ${hot ? "stroke-acid" : "stroke-graphite"}`}
          />
        );
      })}
      {demoEntities.map((e) => {
        const p = demoPositions[e.id];
        const s = entityStyle[e.type];
        const isMasked = masked.includes(e.id);
        return (
          <g key={e.id} onMouseEnter={() => onActive(e.id)} onMouseLeave={() => onActive(null)}>
            {active === e.id ? (
              <rect x={p.x - 14} y={p.y - 14} width={28} height={28} fill="none" strokeWidth={1} className="stroke-paper" />
            ) : null}
            <rect
              x={p.x - 9} y={p.y - 9} width={18} height={18} strokeWidth={2}
              className={`transition-colors ${s.stroke} ${isMasked ? s.fill : "fill-ink"}`}
            />
            <text x={p.x} y={p.y + 30} textAnchor="middle" fontSize="10" className="fill-ash font-mono">
              {e.type}
            </text>
          </g>
        );
      })}
    </svg>
  );
}