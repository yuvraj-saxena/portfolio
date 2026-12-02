"use client";
import { useEffect, useState } from "react";
import { destinations } from "./Nav";
import { toggleTheme } from "@/lib/theme";
import { ThemeToggle } from "./ThemeToggle";

const typing = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
};
const jump = (id: string) =>
  document.getElementById(id)?.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
  });

/**
 * Desktop key-hint bar with single-key shortcuts. They can be switched off with
 * the visible toggle (WCAG 2.1.4), and the console also opens from its own button.
 */
export function KeyHints() {
  const [on, setOn] = useState(true);

  useEffect(() => {
    if (!on) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      if (document.querySelector("dialog[open]")) return;
      const n = Number(e.key);
      if (e.key.length === 1 && n >= 1 && n <= destinations.length) jump(destinations[n - 1].id);
      else if (e.key === "0") jump("top");
      else if (e.key.toLowerCase() === "t") toggleTheme();
      else if (e.key === "/" || e.key === "`") {
        e.preventDefault();
        window.dispatchEvent(new Event("open-console"));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [on]);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 hidden border-t border-graphite bg-ink/95 md:block">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-1 px-gutter py-1.5 font-mono text-meta uppercase text-ash">
        {destinations.map((d, i) => (
          <a key={d.id} href={`#${d.id}`} className="hover:text-acid">
            <span className="text-phosphor">[{i + 1}]</span> {d.label.replace("The ", "")}
          </a>
        ))}
        <button type="button" onClick={() => window.dispatchEvent(new Event("open-console"))} className="hover:text-acid">
          <span className="text-phosphor">[/]</span> Console
        </button>
        <span><span className="text-phosphor">[T]</span> <ThemeToggle className="uppercase hover:text-acid" /></span>
        <button
          type="button"
          aria-pressed={on}
          onClick={() => setOn((v) => !v)}
          className="ml-auto border border-graphite px-2 hover:border-acid hover:text-acid"
        >
          Shortcuts: {on ? "on" : "off"}
        </button>
      </div>
    </div>
  );
}