"use client";
import { useState } from "react";
import { DotScene } from "@/components/DotScene";
import { ParticleText } from "@/components/ParticleText";
import { contact, contactLinks } from "@/content";

export function Contact() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${contact.email}`;
    }
  };
  const subject = encodeURIComponent("Hello Yuvraj");
  const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${contact.email}&su=${subject}`;

  return (
    <div className="grid items-start gap-10 md:grid-cols-12">
      <div className="md:col-span-7">
        <div className="reveal"><ParticleText text={contact.headline} className="max-w-4xl font-grotesk text-display font-black uppercase" /></div>
        <p className="reveal mt-6 max-w-xl text-lg text-paper/80">{contact.copy}</p>

        <div className="reveal mt-8 flex flex-wrap items-center gap-3 font-mono text-meta uppercase">
          <a href={gmail} target="_blank" rel="noreferrer" className="bg-acid px-4 py-3 text-ink hover:bg-paper">
            Write in Gmail →
          </a>
          <a href={`mailto:${contact.email}`} className="border border-paper px-4 py-3 hover:border-acid hover:text-acid">
            Open mail app
          </a>
          <button type="button" onClick={copy} className="border border-paper px-4 py-3 hover:border-acid hover:text-acid">
            {copied ? "Copied ✓" : "Copy address"}
          </button>
          <span aria-live="polite" className="sr-only">{copied ? "Email address copied" : ""}</span>
        </div>
        <p className="reveal mt-2 font-mono text-meta text-ash">No mail app set up? Use Gmail or copy the address.</p>

        <ul className="mt-10 divide-y divide-graphite border-y border-graphite">
          {contactLinks.map((l) => (
            <li key={l.id} className="reveal">
              <a
                href={l.href}
                {...(l.id === "email" ? {} : { target: "_blank", rel: "noreferrer" })}
                className="group flex items-baseline justify-between gap-4 py-4 transition-all hover:pl-3 hover:text-acid"
              >
                <span className="label group-hover:text-acid">{l.label}</span>
                <span className="break-all font-mono text-sm md:text-lg">{l.display} ↗</span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <DotScene className="reveal md:col-span-5" />
    </div>
  );
}