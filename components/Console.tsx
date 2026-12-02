"use client";
import { useEffect, useRef, useState } from "react";
import { destinations } from "@/components/Nav";
import { categoryLabels, contact, contactLinks, profile, projects, skillChains, skillNodes } from "@/content";
import { getTheme, setTheme, toggleTheme } from "@/lib/theme";

const COMMANDS = ["help", "about", "ls", "open", "skills", "chains", "goto", "contact", "copy", "github", "linkedin", "theme", "clear", "exit"];
const HELP = [
  "help                list commands",
  "about               who this is",
  "ls                  list projects",
  "open <project>      open a case file, e.g. open tcp",
  "skills              skills by category",
  "chains              dependency chains",
  "goto <section>      person | work | machinery | archive | contact",
  "contact             email and links",
  "copy email          copy the address",
  "github | linkedin   open a profile",
  "theme [crt|clean]   switch the look",
  "clear | exit",
];
const sectionIds: string[] = destinations.map((d) => d.id);
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const findProject = (q: string) =>
  q ? projects.find((p) => p.id === q || p.id.includes(q) || p.title.toLowerCase().includes(q)) : undefined;

const complete = (v: string) => {
  const parts = v.split(/\s+/);
  const last = parts[parts.length - 1].toLowerCase();
  const pool =
    parts.length <= 1 ? COMMANDS
    : parts[0] === "open" ? projects.map((p) => p.id)
    : parts[0] === "goto" ? sectionIds
    : [];
  const hit = pool.find((c) => c.startsWith(last));
  if (!hit) return v;
  const tail = parts.length <= 1 && ["open", "goto", "copy"].includes(hit) ? " " : "";
  return [...parts.slice(0, -1), hit].join(" ") + tail;
};

export function Console() {
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<string[]>(["portfolio shell · type 'help' for commands"]);
  const [value, setValue] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const history = useRef<string[]>([]);
  const hIdx = useRef(-1);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); input.current?.focus(); }
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    const f = () => setOpen(true);
    window.addEventListener("open-console", f);
    return () => window.removeEventListener("open-console", f);
  }, []);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [lines]);

  const print = (...a: string[]) => setLines((l) => [...l, ...a]);
  const go = (id: string, after?: () => void) => {
    setOpen(false);
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth" });
      after?.();
    }, 80);
  };

  const run = (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    history.current.unshift(cmd);
    hIdx.current = -1;
    const [name, ...rest] = cmd.split(/\s+/);
    const arg = rest.join(" ").toLowerCase();
    const out: string[] = [`$ ${cmd}`];

    switch (name.toLowerCase()) {
      case "help": out.push(...HELP); break;
      case "about":
        out.push(profile.name, `${profile.degree}, ${profile.university}`,
          `Graduating ${profile.graduation} · ${profile.location}`, "", profile.intro);
        break;
      case "ls":
        projects.forEach((p) => out.push(`${p.index}  ${p.id.padEnd(20)} ${p.title}`));
        break;
      case "open": {
        const p = findProject(arg);
        if (!p) { out.push(arg ? `no project matches "${arg}". try: ls` : "usage: open <project>"); break; }
        out.push(`opening ${p.title}…`);
        go(`project-${p.id}`, () =>
          document.querySelector<HTMLButtonElement>(`#project-${p.id} button[aria-haspopup="dialog"]`)?.click());
        break;
      }
      case "skills":
        (Object.keys(categoryLabels) as (keyof typeof categoryLabels)[])
          .filter((c) => c !== "concept")
          .forEach((c) =>
            out.push(`${categoryLabels[c].padEnd(12)} ${skillNodes.filter((n) => n.category === c).map((n) => n.label).join(", ")}`));
        break;
      case "chains":
        skillChains.forEach((c) => out.push(`${c.label}: ${c.path.join(" → ")}`));
        break;
      case "goto": {
        const id = sectionIds.find((s) => s === arg.replace(/^the\s+/, ""));
        if (!id) { out.push("usage: goto person | work | machinery | archive | contact"); break; }
        out.push(`going to ${id}…`);
        go(id);
        break;
      }
      case "contact":
        out.push(contact.email, ...contactLinks.filter((l) => l.id !== "email").map((l) => l.display));
        break;
      case "copy":
        if (arg === "email") {
          navigator.clipboard.writeText(contact.email).then(
            () => print(`copied ${contact.email}`),
            () => print(`could not copy. address: ${contact.email}`),
          );
          out.push("copying…");
        } else out.push("usage: copy email");
        break;
      case "github":
      case "linkedin": {
        const l = contactLinks.find((x) => x.id === name.toLowerCase());
        if (l) { window.open(l.href, "_blank", "noopener,noreferrer"); out.push(`opening ${l.display}…`); }
        break;
      }
      case "theme":
        if (arg === "crt" || arg === "clean") setTheme(arg);
        else toggleTheme();
        out.push(`theme: ${getTheme()}`);
        break;
      case "clear": setLines([]); return;
      case "exit": setOpen(false); return;
      default: out.push(`command not found: ${name}. type 'help'.`);
    }
    setLines((l) => [...l, ...out]);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") { run(value); setValue(""); }
    else if (e.key === "ArrowUp") {
      e.preventDefault();
      const n = Math.min(hIdx.current + 1, history.current.length - 1);
      if (n >= 0) { hIdx.current = n; setValue(history.current[n]); }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const n = hIdx.current - 1;
      hIdx.current = n;
      setValue(n >= 0 ? history.current[n] : "");
    } else if (e.key === "Tab") {
      e.preventDefault();
      setValue(complete(value));
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label="Open terminal"
        onClick={() => setOpen(true)}
        className="fixed bottom-16 right-3 z-40 border border-phosphor/60 bg-ink px-3 py-2 font-mono text-meta text-phosphor md:hidden"
      >
        {">_"}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="console-title"
        onClose={() => setOpen(false)}
        onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
        className="console-dialog"
      >
        <div className="scanlines relative flex max-h-[70dvh] min-h-[22rem] flex-col p-4 font-mono text-sm">
          <div className="flex items-center justify-between">
            <h2 id="console-title" className="text-meta uppercase">visitor@yuvraj ~ shell</h2>
            <button type="button" onClick={() => setOpen(false)} className="border border-phosphor/50 px-2 py-1 text-meta uppercase hover:bg-phosphor hover:text-ink">
              Esc
            </button>
          </div>
          <div ref={log} role="log" aria-live="polite" className="mt-3 flex-1 overflow-y-auto whitespace-pre-wrap break-words">
            {lines.map((l, i) => <p key={i}>{l || "\u00a0"}</p>)}
          </div>
          <div className="mt-3 flex items-center gap-2 border-t border-phosphor/30 pt-3">
            <label htmlFor="console-input" className="shrink-0">$</label>
            <input
              id="console-input"
              ref={input}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={onKeyDown}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="min-w-0 flex-1 bg-transparent text-phosphor caret-phosphor outline-none"
            />
          </div>
        </div>
      </dialog>
    </>
  );
}