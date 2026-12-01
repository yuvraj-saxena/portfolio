"use client";
import { useState } from "react";

const gauss = (h: number, m: number, s: number) => Math.exp(-((h - m) ** 2) / (2 * s * s));
const hours = Array.from({ length: 24 }, (_, h) => h);
// Synthetic curves for illustration only. They are not model output.
const demand = hours.map((h) => 40 + 32 * gauss(h, 13, 4) + 12 * gauss(h, 20, 2));
const solar = hours.map((h) => (h >= 6 && h <= 18 ? 62 * Math.sin((Math.PI * (h - 6)) / 12) : 0));
const used = hours.map((_, h) => Math.min(solar[h], demand[h])); // renewable-first
const W = 480, H = 200, VMAX = 100;
const px = (h: number) => (h / 23) * W;
const py = (v: number) => H - (v / VMAX) * H;
const line = (a: number[]) => a.map((v, h) => `${h ? "L" : "M"}${px(h).toFixed(1)} ${py(v).toFixed(1)}`).join(" ");
const area = (a: number[]) => `${line(a)} L${W} ${H} L0 ${H} Z`;

export function PhalanxVisual() {
  return (
    <svg viewBox="0 0 300 130" className="h-auto w-full font-mono" fontSize="10">
      <line x1="60" y1="30" x2="230" y2="65" strokeWidth="3" className="flow stroke-signal" />
      <line x1="60" y1="100" x2="230" y2="65" strokeWidth="1" className="flow stroke-ash" />
      {[["SOLAR", 60, 30], ["GRID", 60, 100], ["CAMPUS", 240, 65]].map(([t, x, y]) => (
        <g key={t as string}>
          <rect x={(x as number) - 24} y={(y as number) - 12} width="48" height="24" className="fill-ink stroke-paper" />
          <text x={x as number} y={(y as number) + 4} textAnchor="middle" className="fill-paper">{t}</text>
        </g>
      ))}
    </svg>
  );
}

export function PhalanxDemo() {
  const [h, setH] = useState(12);
  const fromSolar = used[h], fromGrid = demand[h] - used[h];
  const rows: [string, number][] = [
    ["Demand", demand[h]], ["Solar available", solar[h]],
    ["Served by solar", fromSolar], ["From grid", fromGrid],
  ];
  return (
    <div>
      <p className="font-mono text-meta uppercase text-signal">Illustrative curves · arbitrary units · not model output</p>
      <svg viewBox={`0 0 ${W} ${H + 18}`} role="img" className="mt-3 h-auto w-full bg-charcoal font-mono"
        aria-label="Illustrative day curves of campus demand and solar generation">
        <path d={area(used)} className="fill-signal" opacity="0.55" />
        <path d={line(demand)} fill="none" strokeWidth="2" className="stroke-paper" />
        <path d={line(solar)} fill="none" strokeWidth="2" className="stroke-acid" />
        <line x1={px(h)} x2={px(h)} y1="0" y2={H} strokeWidth="1" className="stroke-paper" />
        {[0, 6, 12, 18, 23].map((t) => (
          <text key={t} x={px(t)} y={H + 14} textAnchor="middle" fontSize="10" className="fill-ash">{String(t).padStart(2, "0")}</text>
        ))}
      </svg>
      <ul className="mt-2 flex flex-wrap gap-4 font-mono text-meta uppercase">
        <li><span className="mr-2 inline-block h-0.5 w-4 bg-paper align-middle" />Demand</li>
        <li><span className="mr-2 inline-block h-0.5 w-4 bg-acid align-middle" />Solar</li>
        <li><span className="mr-2 inline-block size-2.5 bg-signal/60 align-middle" />Served by solar first</li>
      </ul>
      <label className="mt-4 block font-mono text-meta uppercase" htmlFor="phalanx-hour">
        Hour of day: {String(h).padStart(2, "0")}:00
      </label>
      <input id="phalanx-hour" type="range" min={0} max={23} value={h}
        onChange={(e) => setH(Number(e.target.value))} className="mt-1 w-full accent-[#d4ff1a]" />
      <dl className="mt-3 grid grid-cols-2 gap-px bg-graphite sm:grid-cols-4">
        {rows.map(([k, v]) => (
          <div key={k} className="bg-charcoal p-3">
            <dt className="label">{k}</dt>
            <dd className="font-grotesk text-3xl font-black">{Math.round(v)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 font-mono text-meta text-ash">Renewable-first: solar covers demand up to what it generates, and the grid supplies the rest.</p>
    </div>
  );
}