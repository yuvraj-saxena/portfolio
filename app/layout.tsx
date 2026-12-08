import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "./globals.css";
import { contactLinks, profile } from "@/content";
import { siteUrl } from "@/lib/site";
import { GlyphBackground } from "@/components/GlyphBackground";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${profile.name}'s Portfolio`,
    template: `%s · ${profile.name}`,
  },
  description: profile.intro,
  alternates: { canonical: "/" },
  openGraph: {
    title: profile.name,
    description: profile.tagline,
    type: "website",
    siteName: profile.name,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: profile.name, description: profile.tagline },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0a",
  width: "device-width",
  initialScale: 1,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  url: siteUrl,
  affiliation: { "@type": "CollegeOrUniversity", name: profile.university },
  sameAs: contactLinks.filter((l) => l.id !== "email").map((l) => l.href),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* If JS is disabled, skip the intro animation and show the final content. */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("theme")==="crt")document.documentElement.dataset.theme="crt"}catch(e){}` }} />
        <noscript>
          <style>{`[data-intro] .name-letter,[data-intro] .intro-final{opacity:1!important}[data-intro] .intro-words{display:none}`}</style>
        </noscript>
      </head>
      <body>
        <GlyphBackground />
        <a
          href="#main"
          className="absolute left-2 top-2 z-[200] -translate-y-20 bg-acid px-3 py-2 font-mono text-meta uppercase text-ink focus:translate-y-0"
        >
          Skip to content
        </a>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}