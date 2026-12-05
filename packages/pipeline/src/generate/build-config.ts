import type { LeadRecord } from "@pixel-awning/shared/db";
import {
  SiteConfigSchema,
  type CopyOverride,
  type SiteConfig,
  type SiteConfigInput,
} from "@pixel-awning/shared/schema";
import { nicheTheme } from "@pixel-awning/shared/niches";
import { paletteFor, themeFor } from "@pixel-awning/shared/themes";
import { businessCopy } from "../copy/templates";

export interface BuildOptions {
  override?: CopyOverride;
  now?: Date;
}

/** Build and validate a SiteConfig from a lead's facts, templates and optional copy file. */
export function buildSiteConfig(record: LeadRecord, opts: BuildOptions): SiteConfig {
  const { lead, enrichment, slug } = record;
  const email = lead.email ?? enrichment?.emails[0];
  const copy = businessCopy(lead, enrichment, email);
  const o = opts.override ?? {};

  const hours = lead.hours.length ? lead.hours : (enrichment?.hours ?? []);
  const provenance: Record<string, "source" | "template" | "copy"> = {
    businessName: "source",
    category: "source",
    address: "source",
    hours: "source",
    services: "source",
    about: enrichment?.about ? "source" : "template",
    tagline: "template",
    heroHeadline: "template",
    heroSubtext: "template",
    primaryCta: "source",
  };
  if (lead.phone) provenance.phone = "source";
  if (email) provenance.email = "source";
  for (const key of Object.keys(o)) provenance[key] = "copy";

  const theme = o.theme ?? nicheTheme(lead.niche) ?? themeFor(lead.category);

  const input: SiteConfigInput = {
    slug,
    leadId: lead.id,
    businessName: lead.name,
    niche: lead.niche,
    category: lead.category,
    theme,
    palette: paletteFor(theme, enrichment?.brandColor),
    tagline: o.tagline ?? copy.tagline,
    heroHeadline: o.heroHeadline ?? copy.heroHeadline,
    heroSubtext: o.heroSubtext ?? copy.heroSubtext,
    primaryCta: { label: copy.ctaLabel, href: copy.ctaHref },
    servicesTitle: o.servicesTitle ?? copy.servicesTitle,
    services: o.services ?? (enrichment?.menuItems ?? []).slice(0, 12),
    aboutTitle: o.aboutTitle ?? copy.aboutTitle,
    about: o.about ?? copy.about,
    address: lead.address,
    phone: lead.phone,
    email,
    hours,
    geo: lead.geo,
    rating: lead.rating,
    reviewCount: lead.reviewCount,
    reviews: [],
    images: [],
    seo: { title: copy.seoTitle, description: copy.seoDescription },
    generatedAt: (opts.now ?? new Date()).toISOString(),
    provenance,
  };

  return SiteConfigSchema.parse(input);
}
