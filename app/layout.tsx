import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "./globals.css";
import { profile } from "@/content";

export const metadata: Metadata = {
  title: `${profile.name} — A Mind Under Construction`,
  description: profile.intro,
  openGraph: {
    title: profile.name,
    description: profile.tagline,
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* If JS is disabled, skip the intro animation and show the final content. */}
        <noscript>
          <style>{`[data-intro] .name-letter,[data-intro] .intro-final{opacity:1!important}[data-intro] .intro-words{display:none}`}</style>
        </noscript>
      </head>
      <body>
        <a
          href="#main"
          className="absolute left-2 top-2 z-[200] -translate-y-20 bg-acid px-3 py-2 font-mono text-meta uppercase text-ink focus:translate-y-0"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}