"use client";
import { useEffect, useState } from "react";

const N = 6;
const box = "border border-paper px-2 py-6 font-mono text-meta uppercase";

export function TcpVisual() {
  return (
    <div className="flex items-center gap-3">
      <div className={box}>Client</div>
      <div className="relative h-16 flex-1">
        <div className="absolute inset-x-0 top-1/2 h-px bg-graphite" />
        {[0, 1, 2].map((i) => (
          <span key={i} className="packet top-3 h-2 w-2 bg-signal" style={{ animationDelay: `${i * 0.8}s` }} />
        ))}
        {[0, 1, 2].map((i) => (
          <span key={i} className="packet bottom-3 h-2 w-2 bg-acid"
            style={{ animationDelay: `${i * 0.8 + 0.4}s`, animationDirection: "reverse" }} />
        ))}
      </div>
      <div className={box}>Server</div>
    </div>
  );
}

/** Illustrative: framed chunks go out, acknowledgements come back. */
export function TcpDemo() {
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const total = N * 2;

  useEffect(() => {
    if (!running) return;
    if (step >= total) { setRunning(false); return; }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => setStep((s) => s + 1), reduce ? 0 : 650);
    return () => window.clearTimeout(t);
  }, [running, step, total]);

  const acked = Math.floor(step / 2);
  const sending = step % 2 === 1; // last event was a frame going out
  const log = Array.from({ length: step }, (_, e) =>
    e % 2 === 0 ? `CLIENT → SERVER  frame ${e / 2 + 1}/${N}` : `SERVER → CLIENT  ack ${(e - 1) / 2 + 1}`,
  ).slice(-4);

  return (
    <div>
      <p className="font-mono text-meta uppercase text-signal">Illustrative · not a capture of the real program</p>
      <p className="mt-2 font-mono text-meta text-ash">Frame = [ header | payload ], so the receiver knows where each message ends.</p>

      <div className="mt-4 flex items-center gap-3">
        <div className={box}>Client</div>
        <div className="relative h-10 flex-1 border-y border-graphite">
          {step > 0 && step < total + 1 ? (
            <span
              className={`absolute top-1/2 size-3 -translate-y-1/2 transition-all duration-500 ${sending ? "left-[80%] bg-signal" : "left-[15%] bg-acid"}`}
            />
          ) : null}
        </div>
        <div className={box}>Server</div>
      </div>

      <ol className="mt-4 grid grid-cols-6 gap-1 font-mono text-meta uppercase">
        {Array.from({ length: N }, (_, i) => {
          const state = step > 2 * i + 1 ? "ack" : step > 2 * i ? "sent" : "queued";
          const cls = state === "ack" ? "bg-acid text-ink" : state === "sent" ? "bg-signal text-ink" : "border border-ash text-ash";
          return <li key={i} className={`px-1 py-2 text-center ${cls}`}>#{i + 1} {state}</li>;
        })}
      </ol>

      <pre className="mt-4 min-h-24 whitespace-pre-wrap bg-charcoal p-3 font-mono text-xs text-paper/80">
        {log.length ? log.join("\n") : "> idle"}
      </pre>

      <div className="mt-4 flex flex-wrap items-center gap-3 font-mono text-meta uppercase">
        <button type="button" disabled={running || step >= total} onClick={() => setRunning(true)}
          className="border border-paper px-3 py-2 hover:bg-acid hover:text-ink disabled:opacity-40">
          {step === 0 ? "Send file" : "Resume"}
        </button>
        <button type="button" disabled={running || step >= total} onClick={() => setStep((s) => s + 1)}
          className="border border-ash px-3 py-2 hover:border-acid hover:text-acid disabled:opacity-40">
          Step
        </button>
        <button type="button" disabled={step === 0 && !running} onClick={() => { setRunning(false); setStep(0); }}
          className="border border-ash px-3 py-2 hover:border-acid hover:text-acid disabled:opacity-40">
          Reset
        </button>
        <span aria-live="polite" className="text-ash">{acked} / {N} frames acknowledged</span>
      </div>
    </div>
  );
}