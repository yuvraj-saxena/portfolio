"use client";
import { useState } from "react";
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
  return (
    <div>
      <p className="reveal max-w-4xl font-grotesk text-display font-black uppercase">{contact.headline}</p>
      <p className="reveal mt-6 max-w-xl text-lg text-paper/80">{contact.copy}</p>
      <div className="reveal mt-8 flex flex-wrap items-center gap-3 font-mono text-meta uppercase">
        <a href={`mailto:${contact.email}`} className="bg-acid px-4 py-3 text-ink hover:bg-paper">Send an email →</a>
        <button type="button" onClick={copy} className="border border-paper px-4 py-3 hover:border-acid hover:text-acid">
          {copied ? "Copied ✓" : "Copy address"}
        </button>
        <span aria-live="polite" className="sr-only">{copied ? "Email address copied" : ""}</span>
      </div>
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
  );
}