import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { SiteConfigSchema, type SiteConfig } from "@glowup/shared/schema";

const SITES_DIR = process.env.SITES_DIR ?? resolve(process.cwd(), "../../data/sites");
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Read and validate one demo's config; null if there is none. */
export function getSite(slug: string): SiteConfig | null {
  if (!SLUG.test(slug)) return null;
  const file = join(SITES_DIR, `${slug}.json`);
  if (!existsSync(file)) return null;
  const parsed = SiteConfigSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.success) {
    throw new Error(`data/sites/${slug}.json is invalid:\n${parsed.error.message}`);
  }
  return parsed.data;
}

export function listSites(): SiteConfig[] {
  if (!existsSync(SITES_DIR)) return [];
  return readdirSync(SITES_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => getSite(f.slice(0, -5)))
    .filter((s): s is SiteConfig => s !== null)
    .sort((a, b) => a.businessName.localeCompare(b.businessName));
}

/**
 * Params for generateStaticParams. A static export needs at least one page, so with
 * no demos yet it emits a placeholder that renders as "not found".
 */
export function siteParams(): Array<{ slug: string }> {
  const slugs = listSites().map((s) => ({ slug: s.slug }));
  return slugs.length ? slugs : [{ slug: "no-demos-yet" }];
}

export function directionsUrl(site: SiteConfig): string {
  const { street, city, region, postcode } = site.address;
  const destination = [site.businessName, street, city, `${region} ${postcode ?? ""}`.trim()].join(", ");
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

export function fullAddress(site: SiteConfig): string {
  const { street, city, region, postcode } = site.address;
  return `${street}, ${city}, ${region}${postcode ? ` ${postcode}` : ""}`;
}
