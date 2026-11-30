import { projects } from "@/content";
import { BaselineRow } from "./BaselineRow";
import { GlossApiRow } from "./GlossApiRow";

export function ProjectList() {
  return (
    <ol className="mt-10 divide-y divide-graphite border-y border-graphite">
      {projects.map((p) =>
        p.id === "glossapi" ? (
          <GlossApiRow key={p.id} project={p} />
        ) : (
          <BaselineRow key={p.id} project={p} />
        ),
      )}
    </ol>
  );
}