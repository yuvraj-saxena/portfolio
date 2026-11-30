type Props = {
  /** What is missing, e.g. "GitHub repository URL". */
  what: string;
  /** Optional extra context for the reader. */
  hint?: string;
  className?: string;
};

/**
 * Visibly marked stand-in for missing data. Use this instead of inventing
 * a URL, screenshot, metric or piece of writing.
 */
export function Placeholder({ what, hint, className = "" }: Props) {
  return (
    <div
      role="note"
      className={`placeholder-hatch border border-dashed border-signal/70 p-3 font-mono text-meta uppercase text-signal ${className}`}
    >
      <span className="bg-ink px-1">Placeholder</span>
      <span className="ml-2 text-paper">{what}</span>
      {hint ? <p className="mt-1 normal-case tracking-normal text-ash">{hint}</p> : null}
    </div>
  );
}
