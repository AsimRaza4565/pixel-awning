import { z } from "zod";

export const THEME_IDS = ["warm-local", "bold-diner", "elegant-bistro"] as const;
export const ThemeIdSchema = z.enum(THEME_IDS);
export type ThemeId = z.infer<typeof ThemeIdSchema>;

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "expected a #rrggbb colour");

export const AddressSchema = z.object({
  street: z.string().min(1).max(120),
  city: z.string().min(1).max(80),
  region: z.string().min(1).max(40),
  postcode: z.string().max(20).optional(),
  country: z.string().length(2).default("US"),
});
export type Address = z.infer<typeof AddressSchema>;

export const GeoSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

/** One line of opening hours, e.g. { days: "Mon–Fri", time: "7:00 AM – 3:00 PM" }. */
export const HoursRowSchema = z.object({
  days: z.string().min(1).max(40),
  time: z.string().min(1).max(40),
});
export type HoursRow = z.infer<typeof HoursRowSchema>;

export const LEAD_STATUSES = ["new", "contacted", "replied", "won", "lost", "skipped", "suppressed"] as const;
export const LeadStatusSchema = z.enum(LEAD_STATUSES);
export type LeadStatus = z.infer<typeof LeadStatusSchema>;

/** Facts about a business as retrieved from a data source. Nothing here is invented. */
export const LeadSchema = z.object({
  id: z.string().min(1),
  source: z.enum(["mock", "overture", "manual"]),
  name: z.string().min(1).max(120),
  niche: z.string().min(1),
  /** Human-readable category, e.g. "pizza place". */
  category: z.string().min(1).max(60),
  address: AddressSchema,
  geo: GeoSchema.optional(),
  phone: z.string().max(30).optional(),
  email: z.email().optional(),
  website: z.url().optional(),
  socials: z.array(z.url()).default([]),
  hours: z.array(HoursRowSchema).default([]),
  rating: z.number().min(0).max(5).optional(),
  reviewCount: z.number().int().nonnegative().optional(),
});
export type Lead = z.infer<typeof LeadSchema>;

export const CheckStateSchema = z.enum(["pending", "done", "error"]);
export type CheckState = z.infer<typeof CheckStateSchema>;

export const MenuItemSchema = z.object({
  name: z.string().min(1).max(60),
  description: z.string().max(160).optional(),
});

/** What we learned from the business's own website. */
export const EnrichmentSchema = z.object({
  fetchedAt: z.string(),
  menuItems: z.array(MenuItemSchema).default([]),
  /** Facts summarised from their About text; used to write copy, never republished verbatim. */
  about: z.string().max(700).optional(),
  brandColor: hex.optional(),
  /** Opening hours published in the site's structured data (schema.org). */
  hours: z.array(HoursRowSchema).default([]),
  emails: z.array(z.email()).default([]),
  socials: z.array(z.url()).default([]),
});
export type Enrichment = z.infer<typeof EnrichmentSchema>;

/** What a check of the business's current website found. Feeds the score. */
export const SiteSignalsSchema = z.object({
  checkedAt: z.string(),
  hasWebsite: z.boolean(),
  reachable: z.boolean().optional(),
  /** The site refused automated requests (bot protection or robots.txt). */
  blocked: z.boolean().optional(),
  finalUrl: z.string().optional(),
  sslError: z.boolean().optional(),
  parked: z.boolean().optional(),
  https: z.boolean().optional(),
  viewport: z.boolean().optional(),
  /** PageSpeed Insights mobile performance, 0–100. */
  pagespeedMobile: z.number().min(0).max(100).optional(),
  copyrightYear: z.number().int().optional(),
  telLink: z.boolean().optional(),
  /** The page embeds Flash, which no browser plays anymore. */
  flash: z.boolean().optional(),
  /** The page is a frameset, a 1990s layout technique. */
  frames: z.boolean().optional(),
  /** A discontinued site builder made the page, e.g. "Microsoft FrontPage". */
  oldBuilder: z.string().max(40).optional(),
  /** Why the business looks closed (site says so, domain gone, parked); such leads are skipped. */
  closed: z.string().max(120).optional(),
});
export type SiteSignals = z.infer<typeof SiteSignalsSchema>;

export const PaletteSchema = z.object({
  primary: hex,
  onPrimary: hex,
  accent: hex,
  bg: hex,
  surface: hex,
  text: hex,
  muted: hex,
});
export type Palette = z.infer<typeof PaletteSchema>;

/** Where each SiteConfig field came from, for the facts audit. */
export const ProvenanceSchema = z.enum(["source", "template", "copy"]);

export const SiteConfigSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  leadId: z.string().min(1),
  businessName: z.string().min(1).max(120),
  niche: z.string().min(1),
  category: z.string().min(1).max(60),
  theme: ThemeIdSchema,
  palette: PaletteSchema,
  tagline: z.string().min(1).max(80),
  heroHeadline: z.string().min(1).max(70),
  heroSubtext: z.string().min(1).max(180),
  primaryCta: z.object({
    label: z.string().min(1).max(28),
    href: z.string().regex(/^(tel:\+?[0-9]+|mailto:\S+@\S+)$/, "must be a tel: or mailto: link"),
  }),
  servicesTitle: z.string().min(1).max(40),
  services: z.array(MenuItemSchema).max(12),
  aboutTitle: z.string().min(1).max(40),
  about: z.string().min(1).max(700),
  address: AddressSchema,
  phone: z.string().max(30).optional(),
  email: z.email().optional(),
  hours: z.array(HoursRowSchema),
  geo: GeoSchema.optional(),
  rating: z.number().min(0).max(5).optional(),
  reviewCount: z.number().int().nonnegative().optional(),
  reviews: z
    .array(
      z.object({
        author: z.string().min(1).max(40),
        text: z.string().min(1).max(400),
        source: z.string().min(1).max(40),
      }),
    )
    .default([]),
  images: z
    .array(z.object({ url: z.string().min(1), alt: z.string().min(1), credit: z.string().min(1) }))
    .default([]),
  seo: z.object({
    title: z.string().min(1).max(70),
    description: z.string().min(1).max(160),
  }),
  generatedAt: z.string(),
  provenance: z.record(z.string(), ProvenanceSchema).default({}),
});
export type SiteConfig = z.infer<typeof SiteConfigSchema>;
export type SiteConfigInput = z.input<typeof SiteConfigSchema>;

/** Fields a copy file (data/copy/{slug}.json) may override. Facts stay out of reach. */
export const CopyOverrideSchema = SiteConfigSchema.pick({
  tagline: true,
  heroHeadline: true,
  heroSubtext: true,
  servicesTitle: true,
  aboutTitle: true,
  about: true,
  theme: true,
})
  .extend({ services: z.array(MenuItemSchema).max(12) })
  .partial()
  .strict();
export type CopyOverride = z.infer<typeof CopyOverrideSchema>;

/** Owner settings, edited in the dashboard. */
export const SettingsSchema = z.object({
  senderName: z.string().max(80).default(""),
  studioName: z.string().min(1).max(60).default("Pixel Awning"),
  senderEmail: z.string().max(120).default(""),
  senderAddress: z.string().max(200).default(""),
  priceOneTime: z.string().max(30).default("$149"),
  priceMonthly: z.string().max(30).default(""),
});
export type Settings = z.infer<typeof SettingsSchema>;
