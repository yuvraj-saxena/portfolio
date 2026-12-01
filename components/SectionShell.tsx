"use client";
import { useLayoutEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { DitherBand } from "@/components/DitherBand";

type Props = { id: string; index: string; title: string; kicker: string; children: React.ReactNode };

/**
 * Sections are joined by a "thread": a line that draws itself down from the
 * previous section on scroll, ending in a node, so moving between destinations
 * reads as travelling along one structure rather than cutting between pages.
 */
export function SectionShell({ id, index, title, kicker, children }: Props) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(".thread", { scaleY: 0 }, {
        scaleY: 1, ease: "none", transformOrigin: "top",
        scrollTrigger: { trigger: el, start: "top 95%", end: "top 45%", scrub: true },
      });
      gsap.fromTo(".title-inner", { yPercent: 110 }, {
        yPercent: 0, duration: 0.9, ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 70%", once: true },
      });
      gsap.fromTo(".reveal", { autoAlpha: 0, y: 24 }, {
        autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.08, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 60%", once: true },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} id={id} aria-labelledby={`${id}-title`} className="relative scroll-mt-12 border-b border-graphite">
      <DitherBand className="absolute inset-x-0 top-0 h-20 w-full" max={0.3} />
      <div aria-hidden="true" className="thread absolute left-gutter top-0 h-24 w-px origin-top bg-signal" />
      <div aria-hidden="true" className="absolute left-gutter top-24 size-2.5 -translate-x-[4.5px] bg-signal" />
      <div className="mx-auto max-w-7xl px-gutter pb-28 pt-36">
        <p className="label">{index} / {kicker}</p>
        <h2 id={`${id}-title`} className="mt-2 overflow-hidden pb-2 font-grotesk text-display font-black uppercase">
          <span className="title-inner text-dots block">{title}</span>
        </h2>
        <div className="mt-12">{children}</div>
      </div>
    </section>
  );
}