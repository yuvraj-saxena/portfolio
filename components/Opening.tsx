"use client";
import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { profile } from "@/content";

const KEY = "intro-seen";
const seen = () => {
  try { return sessionStorage.getItem(KEY) === "1"; } catch { return false; }
};
const markSeen = () => {
  try { sessionStorage.setItem(KEY, "1"); } catch { /* storage unavailable */ }
};

const SystemGraph = dynamic(() => import("./SystemGraph"), { ssr: false });

const GlyphCode = dynamic(() => import("./GlyphCode"), { ssr: false });

const DitherPortrait = dynamic(() => import("./DitherPortrait"), { ssr: false });

const wordStyles = [
  "left-[4%] top-[9%] -rotate-3 text-paper",
  "left-[40%] top-[22%] rotate-2 text-signal",
  "left-[6%] top-[40%] -rotate-2 text-acid",
  "left-[16%] top-[55%] rotate-1 text-outline",
  "left-[48%] top-[72%] -rotate-3 text-signal",
];

const letters = (word: string, cls: string) =>
  word.split("").map((c, i) => (
    <span key={i} className={`${cls} inline-block`}>{c}</span>
  ));

export function Opening() {
  const root = useRef<HTMLElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [playing, setPlaying] = useState(true);
  const [graph, setGraph] = useState(false);

  // Mount the canvas work only after first paint.
  useEffect(() => {
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = ric(() => setGraph(true));
    return () => cancel(id as number);
  }, []);

    useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    if (prefersReducedMotion() || seen()) {
      el.dataset.intro = "done";
      setPlaying(false);
      return;
    }
    const r = gsap.utils.random;
    const ctx = gsap.context(() => {
      gsap.set(".name-letter, .intro-final, .intro-word .ch", { autoAlpha: 0 });
      el.dataset.intro = "running";

      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: () => { el.dataset.intro = "done"; setPlaying(false); markSeen(); },
      });
      el.querySelectorAll<HTMLElement>(".intro-word").forEach((w, i) => {
        tl.fromTo(
          w.querySelectorAll(".ch"),
          { autoAlpha: 0, x: () => r(-40, 40), y: () => r(-60, 60), rotate: () => r(-30, 30) },
          { autoAlpha: 1, x: 0, y: 0, rotate: 0, duration: 0.25, stagger: 0.02 },
          i * 0.3,
        );
      });
      // BREAK: everything fragments.
      tl.to(".intro-word .ch", {
        x: () => r(-320, 320), y: () => r(-260, 260), rotate: () => r(-120, 120),
        autoAlpha: 0, duration: 0.5, ease: "power2.in",
        stagger: { each: 0.004, from: "random" },
      }, 1.9);
      // UNDERSTAND: the name assembles from the debris.
      tl.fromTo(".name-letter",
        { autoAlpha: 0, x: () => r(-220, 220), y: () => r(-160, 160), rotate: () => r(-40, 40) },
        { autoAlpha: 1, x: 0, y: 0, rotate: 0, duration: 0.6, ease: "expo.out", stagger: 0.035 },
        2.1);
      tl.fromTo(".intro-final", { autoAlpha: 0, y: 18 },
        { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.1 }, 2.6);
      tlRef.current = tl;
    }, el);
    return () => { ctx.revert(); tlRef.current = null; };
  }, []);

  return (
    <section
      id="top"
      ref={root}
      data-intro="pending"
      aria-labelledby="hero-title"
      className="scanlines relative isolate min-h-dvh overflow-hidden border-b border-graphite"
    >
      {graph ? (
        <>
          <GlyphCode />
          <SystemGraph />
          <DitherPortrait
            clean={{ src: "/hero-city-retro.jpg", anchorY: 0.5 }}
            crt={{ src: "/hero-city-nyc.jpg", anchorY: 0.4 }}
            className="pointer-events-none absolute inset-0 z-[1] opacity-55"
          />
        </>
      ) : null}
      <div aria-hidden="true" className="intro-words pointer-events-none absolute inset-0 select-none">
        {profile.openingWords.map((w, i) => (
          <div
            key={w}
            className={`intro-word absolute font-grotesk text-[clamp(3rem,12vw,11rem)] font-black leading-none tracking-tighter ${wordStyles[i]}`}
          >
            {letters(w, "ch")}
          </div>
        ))}
      </div>

      <div className="relative z-10 mx-auto flex min-h-dvh max-w-7xl flex-col justify-end px-gutter pb-24 pt-28 md:pb-16">
        <p className="intro-final label">KIIT · B.Tech CSE · {profile.graduation} · {profile.location}</p>
        <h1 id="hero-title" className="mt-3 font-grotesk text-mega font-black uppercase">
          <span className="sr-only">{profile.name}</span>
          <span aria-hidden="true" className="block">{letters("YUVRAJ", "name-letter")}</span>
          <span aria-hidden="true" className="block text-outline">{letters("SAXENA", "name-letter")}</span>
        </h1>
        <p className="intro-final mt-8 max-w-2xl font-serif text-[clamp(1.5rem,3vw,2.25rem)] italic leading-tight">
          {profile.tagline}
        </p>
        <p className="intro-final mt-4 max-w-xl text-base text-paper/80">{profile.intro}</p>
        <p className="intro-final mt-6 flex flex-wrap gap-x-6 gap-y-2 font-mono text-meta uppercase">
          <a className="hover:text-acid" href="#work">→ Projects &amp; experience</a>
          <a className="hover:text-acid" href="#machinery">→ Skills</a>
          <a className="hover:text-acid" href="#contact">→ Contact</a>
        </p>
      </div>

      {playing ? (
        <button
          type="button"
          onClick={() => tlRef.current?.progress(1)}
          className="absolute right-gutter top-16 z-20 border border-ash px-3 py-2 font-mono text-meta uppercase hover:border-acid hover:text-acid"
        >
          Skip intro
        </button>
      ) : null}
    </section>
  );
}