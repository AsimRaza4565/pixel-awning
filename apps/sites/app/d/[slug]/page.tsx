import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { ConceptBanner } from "@/components/ConceptBanner";
import { About, CallBand, Contact, Footer, Header, Rating, StickyCall, Visit } from "@/components/sections";
import { getDemo } from "@/lib/data";
import { THEMES } from "@/themes";

type Props = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const demo = await getDemo((await params).slug);
  if (!demo) return { title: "Not found" };
  const { seo } = demo.site;
  return {
    title: seo.title,
    description: seo.description,
    openGraph: { title: seo.title, description: seo.description, type: "website" },
    robots: { index: false, follow: false },
  };
}

export default async function DemoPage({ params }: Props) {
  const demo = await getDemo((await params).slug);
  if (!demo) notFound();
  const { site, studioName } = demo;
  const theme = THEMES[site.theme];
  const p = site.palette;

  const vars = {
    "--c-bg": p.bg,
    "--c-surface": p.surface,
    "--c-text": p.text,
    "--c-muted": p.muted,
    "--c-primary": p.primary,
    "--c-on-primary": p.onPrimary,
    "--c-accent": p.accent,
    "--f-display": theme.displayFont,
    "--f-body": theme.bodyFont,
  } as CSSProperties;

  return (
    <div id="top" style={vars} className={`site min-h-screen bg-bg text-ink ${theme.fonts} ${theme.page}`}>
      <a
        href="#main"
        className="sr-only z-[60] bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <ConceptBanner business={site.businessName} studio={studioName} />
      <Header site={site} theme={theme} />
      <main id="main">
        <theme.Hero site={site} theme={theme} />
        <theme.Menu site={site} theme={theme} />
        <Rating site={site} theme={theme} />
        <About site={site} theme={theme} />
        <Visit site={site} theme={theme} />
        <CallBand site={site} theme={theme} />
        <Contact site={site} theme={theme} />
      </main>
      <Footer site={site} theme={theme} studio={studioName} />
      <StickyCall site={site} />
    </div>
  );
}
