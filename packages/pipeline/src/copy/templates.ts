import { createHash } from "node:crypto";
import { isFoodNiche, nicheWords } from "@pixel-awning/shared/niches";
import type { Enrichment, Lead } from "@pixel-awning/shared/schema";

/**
 * Template copy built only from retrieved facts. Lines that aren't facts are neutral
 * and approved here; the facts audit treats this file as the list of allowed lines.
 */
export interface TemplateCopy {
  tagline: string;
  heroHeadline: string;
  heroSubtext: string;
  servicesTitle: string;
  aboutTitle: string;
  about: string;
  ctaLabel: string;
  ctaHref: string;
  seoTitle: string;
  seoDescription: string;
}

/** Deterministic choice so re-running generate doesn't reshuffle a demo. */
function pick<T>(seed: string, options: T[]): T {
  const n = parseInt(createHash("sha256").update(seed).digest("hex").slice(0, 8), 16);
  return options[n % options.length]!;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function clip(s: string, max: number): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max / 2)).replace(/[\s,.;:–-]+$/, "")}…`;
}

function listItems(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export function telHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  return `tel:${digits.startsWith("+") ? digits : `+1${digits.replace(/^1(?=\d{10}$)/, "")}`}`;
}

export function businessCopy(lead: Lead, e: Enrichment | undefined, email?: string): TemplateCopy {
  const { name, category, address } = lead;
  const { city, region, street } = address;
  const food = isFoodNiche(lead.niche);
  const words = nicheWords(lead.niche);
  const items = (e?.menuItems ?? []).map((m) => m.name);

  const heroHeadline = pick(
    lead.id,
    food
      ? [`Your neighborhood ${category} in ${city}`, `Find us at ${street}, ${city}`, `See you soon at ${name}`]
      : [`Your local ${category} in ${city}`, `${cap(category)} in ${city}, ${region}`, `Find us at ${street}, ${city}`],
  );

  const heroSubtext =
    food && items.length >= 2
      ? `On the menu: ${listItems(items.slice(0, 3))}. Stop by ${street}${lead.phone ? ` or call ${lead.phone}` : ""}.`
      : food
        ? `Stop by ${street} in ${city}${lead.phone ? `, or call ${lead.phone}` : ""}.`
        : `Visit us at ${street} in ${city}${lead.phone ? `, or call ${lead.phone}` : ""}.`;

  const about =
    e?.about ??
    `${name} is a ${category} at ${street}, ${city}, ${region}.${lead.phone ? ` Call ${lead.phone} with any questions.` : ""}`;

  const cta = lead.phone
    ? { label: `Call ${lead.phone}`, href: telHref(lead.phone) }
    : email
      ? { label: "Email us", href: `mailto:${email}` }
      : undefined;
  if (!cta) throw new Error(`${name}: needs a phone number or email for the call-to-action`);

  return {
    tagline: clip(`${cap(category)} · ${city}, ${region}`, 80),
    heroHeadline: clip(heroHeadline, 70),
    heroSubtext: clip(heroSubtext, 180),
    servicesTitle: words.offerTitle,
    aboutTitle: `About ${name}`.length <= 40 ? `About ${name}` : "About us",
    about: clip(about, 700),
    ctaLabel: clip(cta.label, 28),
    ctaHref: cta.href,
    seoTitle: clip(`${name} | ${cap(category)} in ${city}, ${region}`, 70),
    seoDescription: clip(
      `${name} is a ${category} at ${street}, ${city}, ${region}. ${items.length ? `See the ${words.offer.toLowerCase()}, opening hours and directions.` : "See opening hours and directions."}`,
      160,
    ),
  };
}
