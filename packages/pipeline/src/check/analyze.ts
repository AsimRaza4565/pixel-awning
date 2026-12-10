import { luminance, normaliseHex } from "@pixel-awning/shared/color";
import type { HoursRow } from "@pixel-awning/shared/schema";

/** What a business's homepage HTML tells us. Pure: no network. */
export interface PageFindings {
  viewport: boolean;
  telLink: boolean;
  /** A US phone number appears in the page's visible text. */
  phoneShown: boolean;
  copyrightYear?: number;
  parked: boolean;
  /** The page says the business has closed for good. */
  closedNotice: boolean;
  flash: boolean;
  frames: boolean;
  oldBuilder?: string;
  brandColor?: string;
  emails: string[];
  socials: string[];
  hours: HoursRow[];
  contactUrl?: string;
}

const PARKED = [
  /this domain (?:name )?(?:is|may be) for sale/i,
  /buy this domain/i,
  /domain (?:is )?parked/i,
  /parked (?:free|domain)/i,
  /sedoparking|parkingcrew|bodis\.com|hugedomains|dan\.com\/buy-domain/i,
  /godaddy\.com\/(?:park|forsale)/i,
];

export function analyzeHtml(html: string, pageUrl: string, year = new Date().getFullYear()): PageFindings {
  return {
    viewport: /<meta[^>]+name\s*=\s*["']?viewport/i.test(html),
    telLink: /href\s*=\s*["']\s*tel:/i.test(html),
    phoneShown: /(?:\+?1[\s.-]?)?\(?\b[2-9]\d{2}\)?[\s.-]?\d{3}[\s.-]\d{4}\b/.test(visibleText(html)),
    copyrightYear: copyrightYear(html, year),
    parked: PARKED.some((re) => re.test(html)) && html.length < 60_000,
    closedNotice: closedNotice(html),
    flash: /<(?:embed|object|param)\b[^>]*(?:\.swf\b|x-shockwave-flash)|swfobject\.embedSWF\s*\(/i.test(html),
    frames: /<frameset\b/i.test(html),
    oldBuilder: oldBuilder(html),
    brandColor: brandColor(html),
    emails: emails(html, pageUrl),
    socials: socials(html),
    hours: hoursFromJsonLd(html),
    contactUrl: contactLink(html, pageUrl),
  };
}

const CLOSED = [
  /\bpermanently closed\b/i,
  /\bclosed permanently\b/i,
  /\bclosed for good\b(?!\s+friday)/i,
  /\bclosed (?:our|its|their|the) doors\b/i,
  /\b(?:has|have) closed (?:for good|permanently|its doors|our doors)\b/i,
  /\bout of business\b/i,
  /\bceased (?:operations|trading)\b/i,
  /\bno longer (?:open|in business|operating)\b/i,
];

/** Nearby words that mean "not really closed": a break, a move, or just one location. */
const NOT_CLOSED = /temporar|until further|reopen|re-open|relocat|moved to|new location|other location|for the (?:day|night|holiday|season)|today|tonight/i;

/** The text a visitor reads: no tags, scripts, styles or comments. */
function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&#39;|&rsquo;/gi, "'")
    .replace(/\s+/g, " ");
}

/** True when the page's visible text says the business has shut down for good. */
export function closedNotice(html: string): boolean {
  const text = visibleText(html);
  for (const re of CLOSED) {
    const g = new RegExp(re.source, "gi");
    for (const m of text.matchAll(g)) {
      const around = text.slice(Math.max(0, m.index - 80), m.index + m[0].length + 80);
      if (!NOT_CLOSED.test(around)) return true;
    }
  }
  return false;
}

/**
 * Site builders that were discontinued long ago, as their pages identify them. Only tools
 * that are truly gone are listed, because outreach emails may say so.
 */
const OLD_BUILDERS: Array<[RegExp, string]> = [
  [/<meta[^>]+(?:name\s*=\s*["']generator["'][^>]*content\s*=\s*["'][^"']*frontpage|content\s*=\s*["']frontpage\.editor\.document)/i, "Microsoft FrontPage"],
  [/<meta[^>]+name\s*=\s*["']generator["'][^>]*content\s*=\s*["']iweb\b/i, "Apple iWeb"],
  [/<meta[^>]+name\s*=\s*["']generator["'][^>]*content\s*=\s*["'][^"']*golive/i, "Adobe GoLive"],
  [/<script[^>]+src\s*=\s*["'][^"']*\b(?:museutils|museconfig)\b/i, "Adobe Muse"],
];

function oldBuilder(html: string): string | undefined {
  return OLD_BUILDERS.find(([re]) => re.test(html))?.[1];
}

function copyrightYear(html: string, year: number): number | undefined {
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ");
  const re = /(?:©|&copy;|&#169;|&#xa9;|\bcopyright\b)[^<\d]{0,30}((?:19|20)\d{2})(?:\s*(?:-|–|—|&ndash;|&mdash;|to)\s*((?:19|20)\d{2}))?/gi;
  let best: number | undefined;
  for (const m of text.matchAll(re)) {
    for (const y of [m[1], m[2]]) {
      const n = Number(y);
      if (n >= 1995 && n <= year && (best === undefined || n > best)) best = n;
    }
  }
  return best;
}

function brandColor(html: string): string | undefined {
  const meta = html.match(/<meta[^>]+name\s*=\s*["']theme-color["'][^>]*content\s*=\s*["']([^"']+)["']/i)
    ?? html.match(/<meta[^>]+content\s*=\s*["']([^"']+)["'][^>]*name\s*=\s*["']theme-color["']/i);
  const fromMeta = normaliseHex(meta?.[1]);
  if (fromMeta && isColourful(fromMeta)) return fromMeta;

  const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>|style\s*=\s*["']([^"']*)["']/gi)].map((m) => m[1] ?? m[2] ?? "").join(" ");
  const counts = new Map<string, number>();
  for (const m of css.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)) {
    const hex = normaliseHex(m[1]);
    if (hex && isColourful(hex)) counts.set(hex, (counts.get(hex) ?? 0) + 1);
  }
  const [top] = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  return top && top[1] >= 2 ? top[0] : undefined;
}

/** Saturated enough to be a brand colour, not a grey, white or near-black. */
function isColourful(hex: string): boolean {
  const ch = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const spread = Math.max(...ch) - Math.min(...ch);
  const lum = luminance(hex);
  return spread >= 40 && lum > 0.02 && lum < 0.8;
}

const JUNK_EMAIL = /\.(png|jpe?g|gif|svg|webp)$|@(?:example|sentry|wixpress|domain|email)\.|^(?:name|your|user|email)@|noreply|no-reply/i;

function emails(html: string, pageUrl: string): string[] {
  const host = safeHost(pageUrl);
  const found = new Set<string>();
  const decoded = html.replace(/&#64;|&#x40;|\[at\]|\(at\)/gi, "@");
  for (const m of decoded.matchAll(/mailto:([^"'?\s>]+)/gi)) found.add(decodeURIComponent(m[1]!).toLowerCase());
  const text = decoded.replace(/<[^>]+>/g, " ");
  for (const m of text.matchAll(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi)) found.add(m[0].toLowerCase());
  return [...found]
    .filter((e) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e) && !JUNK_EMAIL.test(e))
    // Prefer addresses on the business's own domain.
    .sort((a, b) => Number(host !== undefined && b.endsWith(`@${host}`)) - Number(host !== undefined && a.endsWith(`@${host}`)))
    .slice(0, 5);
}

const SOCIAL = /^https?:\/\/(?:www\.)?(?:facebook|instagram|tiktok|x|twitter|yelp)\.com\/[^"'\s<>]+/i;

function socials(html: string): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)) {
    const href = m[1]!;
    if (SOCIAL.test(href) && !/sharer|share\.php|intent\/tweet|\/plugins\//i.test(href)) out.add(href.split("?")[0]!);
  }
  return [...out].slice(0, 6);
}

function contactLink(html: string, pageUrl: string): string | undefined {
  const host = safeHost(pageUrl);
  for (const m of html.matchAll(/<a[^>]+href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]{0,80}?)<\/a>/gi)) {
    const [, href, label] = m;
    if (!/contact/i.test(`${href} ${label}`)) continue;
    try {
      const url = new URL(href!, pageUrl);
      if (safeHost(url.toString()) === host && /^https?:$/.test(url.protocol)) return url.toString();
    } catch {
      /* ignore */
    }
  }
  return undefined;
}

function safeHost(u: string): string | undefined {
  try {
    return new URL(u).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return undefined;
  }
}

// ─── Opening hours from schema.org structured data ───────────────────────

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const DAY_INDEX: Record<string, number> = {
  mo: 0, monday: 0, tu: 1, tuesday: 1, we: 2, wednesday: 2, th: 3, thursday: 3,
  fr: 4, friday: 4, sa: 5, saturday: 5, su: 6, sunday: 6,
};

function to12h(t: string): string | undefined {
  const m = t.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!m) return undefined;
  let h = Number(m[1]);
  const min = m[2]!;
  if (h > 24) return undefined;
  const suffix = h >= 12 && h < 24 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${min} ${suffix}`;
}

/** Group consecutive days with the same hours: Mon–Fri · 11:00 AM – 9:00 PM. */
function groupDays(perDay: Map<number, string>): HoursRow[] {
  const rows: HoursRow[] = [];
  let start = -1;
  for (let d = 0; d <= 7; d++) {
    const cur = perDay.get(d);
    const prev = perDay.get(d - 1);
    if (d > 0 && (cur !== prev || d === 7) && start >= 0 && prev !== undefined) {
      const end = d - 1;
      rows.push({ days: start === end ? DAYS[start]! : `${DAYS[start]}–${DAYS[end]}`, time: prev });
      start = -1;
    }
    if (cur !== undefined && start < 0) start = d;
  }
  return rows;
}

function* walk(node: unknown): Generator<Record<string, unknown>> {
  if (Array.isArray(node)) for (const n of node) yield* walk(n);
  else if (node && typeof node === "object") {
    yield node as Record<string, unknown>;
    for (const v of Object.values(node)) if (v && typeof v === "object") yield* walk(v);
  }
}

export function hoursFromJsonLd(html: string): HoursRow[] {
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown;
    try {
      data = JSON.parse(m[1]!.trim());
    } catch {
      continue;
    }
    for (const obj of walk(data)) {
      const perDay = new Map<number, string>();
      const spec = obj.openingHoursSpecification;
      if (spec) {
        for (const s of (Array.isArray(spec) ? spec : [spec]) as Array<Record<string, unknown>>) {
          const opens = to12h(String(s.opens ?? ""));
          const closes = to12h(String(s.closes ?? ""));
          if (!opens || !closes) continue;
          const days = Array.isArray(s.dayOfWeek) ? s.dayOfWeek : [s.dayOfWeek];
          for (const day of days) {
            const key = String(day ?? "").split("/").pop()!.toLowerCase();
            if (key in DAY_INDEX) perDay.set(DAY_INDEX[key]!, `${opens} – ${closes}`);
          }
        }
      }
      const oh = obj.openingHours;
      if (!perDay.size && oh) {
        for (const entry of (Array.isArray(oh) ? oh : [oh]) as unknown[]) {
          const mm = String(entry).match(/^([A-Za-z,\-\s]+)\s+(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/);
          if (!mm) continue;
          const opens = to12h(mm[2]!);
          const closes = to12h(mm[3]!);
          if (!opens || !closes) continue;
          for (const part of mm[1]!.split(",")) {
            const [a, b] = part.trim().toLowerCase().split("-").map((x) => DAY_INDEX[x.trim()]);
            if (a === undefined) continue;
            for (let d = a; d <= (b ?? a); d++) perDay.set(d, `${opens} – ${closes}`);
          }
        }
      }
      if (perDay.size) return groupDays(perDay).slice(0, 7);
    }
  }
  return [];
}
