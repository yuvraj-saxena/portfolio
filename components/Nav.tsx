"use client";
import { Fragment, useEffect, useState } from "react";

export const destinations = [
  { id: "person", label: "The Person" },
  { id: "work", label: "The Work" },
  { id: "machinery", label: "The Machinery" },
  { id: "archive", label: "The Archive" },
  { id: "contact", label: "The Contact" },
] as const;

/**
 * Node-strip navigation. It is also the conventional fallback: plain anchor links,
 * always visible, top on desktop and thumb-reachable at the bottom on mobile.
 */
export function Nav() {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const els = ["top", ...destinations.map((d) => d.id)]
      .map((id) => document.getElementById(id))
      .filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) setActive(e.target.id === "top" ? null : e.target.id);
      }),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const activeIdx = destinations.findIndex((d) => d.id === active);

  return (
    <header className="fixed inset-x-0 bottom-0 z-50 border-t border-graphite bg-ink md:bottom-auto md:top-0 md:border-b md:border-t-0">
      <div className="mx-auto flex max-w-7xl items-center gap-8 px-gutter">
        <a href="#top" className="hidden whitespace-nowrap font-mono text-meta uppercase md:block">
          YS<span className="text-ash"> / mind under construction</span>
        </a>
        <nav aria-label="Primary" className="flex-1">
          <ol className="flex items-center">
            {destinations.map((d, i) => {
              const isActive = d.id === active;
              const reached = activeIdx >= i;
              return (
                <Fragment key={d.id}>
                  {i > 0 ? (
                    <li aria-hidden="true" className={`h-px flex-1 transition-colors duration-300 ${activeIdx >= i ? "bg-signal" : "bg-graphite"}`} />
                  ) : null}
                  <li>
                    <a
                      href={`#${d.id}`}
                      aria-label={d.label}
                      aria-current={isActive ? "location" : undefined}
                      className={`flex min-h-11 items-center gap-2 px-2 font-mono text-meta uppercase md:min-h-12 ${isActive ? "text-acid" : "text-paper/80 hover:text-acid"}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`block size-2.5 border transition-colors ${isActive ? "border-acid bg-acid" : reached ? "border-signal" : "border-ash"}`}
                      />
                      <span aria-hidden="true" className={isActive ? "inline" : "hidden md:inline"}>
                        {d.label}
                      </span>
                    </a>
                  </li>
                </Fragment>
              );
            })}
          </ol>
        </nav>
      </div>
    </header>
  );
}