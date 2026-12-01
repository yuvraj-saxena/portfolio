import { projects } from "@/content";
import { BaselineRow } from "./BaselineRow";
import { CaseRow } from "./CaseRow";
import { GlossApiRow } from "./GlossApiRow";
import { PhalanxDemo, PhalanxVisual } from "./projects/Phalanx";
import { SpamDemo, SpamVisual } from "./projects/Spam";
import { TcpDemo, TcpVisual } from "./projects/Tcp";
import { UfcDemo, UfcVisual } from "./projects/Ufc";

export function ProjectList() {
  return (
    <ol className="mt-10 divide-y divide-graphite border-y border-graphite">
      {projects.map((p) => {
        switch (p.id) {
          case "glossapi":
            return <GlossApiRow key={p.id} project={p} />;
          case "phalanx":
            return <CaseRow key={p.id} project={p} demoTitle="Renewable-first allocation" visual={<PhalanxVisual />} demo={<PhalanxDemo />} />;
          case "ufc-fight-predictor":
            return <CaseRow key={p.id} project={p} demoTitle="Matchup comparison" visual={<UfcVisual />} demo={<UfcDemo />} />;
          case "reliable-tcp":
            return <CaseRow key={p.id} project={p} demoTitle="Frames and acknowledgements" visual={<TcpVisual />} demo={<TcpDemo />} />;
          case "spam-classifier":
            return <CaseRow key={p.id} project={p} demoTitle="Text to features" visual={<SpamVisual />} demo={<SpamDemo metrics={p.metrics} />} />;
          default:
            return <BaselineRow key={p.id} project={p} />;
        }
      })}
    </ol>
  );
}