import Link from "next/link";
import { ParticleText } from "@/components/ParticleText";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-7xl flex-col justify-center px-gutter">
      <p className="label">404 / signal lost</p>
      <ParticleText as="h1" text="This part is still under construction" className="mt-2 font-grotesk text-display font-black uppercase" />
      <Link href="/" className="mt-8 w-fit border border-paper px-4 py-3 font-mono text-meta uppercase hover:bg-acid hover:text-ink">
        ← Back to the start
      </Link>
    </main>
  );
}