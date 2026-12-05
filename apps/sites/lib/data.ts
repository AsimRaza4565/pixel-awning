import { headers } from "next/headers";
import { getDb, getLead, getSettings } from "@pixel-awning/shared/db";
import type { SiteConfig } from "@pixel-awning/shared/schema";

/** A demo's config, or null if there is none or the business asked not to be contacted. */
export async function getDemo(slug: string): Promise<{ site: SiteConfig; studioName: string } | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  const sql = await getDb();
  const record = await getLead(sql, slug);
  if (!record?.site || record.slug !== slug || record.status === "suppressed") return null;
  const settings = await getSettings(sql);
  return { site: record.site, studioName: settings.studioName };
}

/** The address this app is being served from, e.g. https://pixel-awning.vercel.app */
export async function siteOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export function demoPath(slug: string): string {
  return `/d/${slug}`;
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
