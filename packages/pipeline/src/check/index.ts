import type { Enrichment, SiteSignals } from "@pixel-awning/shared/schema";
import { fetchText, isTlsError, parseRobots, robotsAllows, sleep, type FetchedPage } from "../http";
import { analyzeHtml, type PageFindings } from "./analyze";
import { pageSpeed } from "./pagespeed";

export interface WebsiteCheck {
  signals: SiteSignals;
  enrichment: Enrichment;
}

const BLOCKED_STATUS = new Set([401, 403, 406, 429, 503]);
/** Homepage answers that mean the site is gone, not just having a bad moment. */
const GONE_STATUS = new Set([404, 410]);

/** True when a fetch failed because the domain no longer exists in DNS. */
function isDomainGone(err: unknown): boolean {
  return (err as { cause?: { code?: string } })?.cause?.code === "ENOTFOUND";
}

type Attempt = { page: FetchedPage } | { error: unknown };

async function attempt(url: string): Promise<Attempt> {
  try {
    return { page: await fetchText(url) };
  } catch (error) {
    return { error };
  }
}

/**
 * A failure that may be momentary: a timeout, a dropped connection or a server error.
 * A missing domain or a bad certificate won't fix itself, and bot blocks are handled apart.
 */
function mayBeMomentary(r: Attempt): boolean {
  if ("error" in r) return !isDomainGone(r.error) && !isTlsError(r.error);
  return r.page.status >= 500 && !BLOCKED_STATUS.has(r.page.status);
}

/**
 * Check a business's current website the way a visitor would: does it load, is it
 * secure, is it built for phones, how old is it. Also collects facts for the demo.
 * Visits at most three pages (robots.txt, homepage, contact page), a second apart.
 */
export async function checkWebsite(website: string, now = new Date()): Promise<WebsiteCheck> {
  const original = new URL(/^https?:\/\//i.test(website) ? website : `http://${website}`);
  const httpsUrl = new URL(original);
  httpsUrl.protocol = "https:";
  const httpUrl = new URL(original);
  httpUrl.protocol = "http:";

  const signals: SiteSignals = { checkedAt: now.toISOString(), hasWebsite: true };
  const enrichment: Enrichment = { fetchedAt: now.toISOString(), menuItems: [], emails: [], socials: [], hours: [] };

  // PageSpeed runs on Google's servers, in parallel with our own visit.
  const speed = pageSpeed(original.toString());

  // robots.txt: honour "Disallow" for all robots.
  let disallow: string[] = [];
  try {
    const robots = await fetchText(`${httpsUrl.origin}/robots.txt`, 8_000, "text/plain");
    if (robots.status === 200 && !/<html/i.test(robots.text)) disallow = parseRobots(robots.text);
  } catch {
    /* no robots.txt, or unreachable: fine */
  }

  let findings: PageFindings | undefined;
  if (!robotsAllows(disallow, original.pathname || "/")) {
    signals.blocked = true;
  } else {
    await sleep(1000);
    let result = await attempt(httpsUrl.toString());
    if ("error" in result) {
      if (isTlsError(result.error)) signals.sslError = true;
      result = await attempt(httpUrl.toString());
    }
    // "Didn't load" alone is enough to list a lead and is quoted in the email, so give a
    // site one more chance before saying so.
    if (mayBeMomentary(result)) {
      await sleep(3000);
      result = await attempt("page" in result ? result.page.url : (signals.sslError ? httpUrl : original).toString());
    }

    if ("error" in result) {
      signals.reachable = false;
      if (isDomainGone(result.error)) signals.closed = "website address no longer exists";
    } else if (BLOCKED_STATUS.has(result.page.status) || result.page.headers.get("cf-mitigated")) {
      // Bot protection: we can't see the site, so we don't claim anything about it.
      signals.blocked = true;
    } else if (result.page.status >= 400) {
      signals.reachable = false;
      if (GONE_STATUS.has(result.page.status)) signals.closed = `website homepage is gone (HTTP ${result.page.status})`;
    } else {
      const page = result.page;
      signals.reachable = true;
      signals.finalUrl = page.url;
      signals.https = page.url.startsWith("https:");
      findings = analyzeHtml(page.text, page.url, now.getFullYear());
      signals.viewport = findings.viewport;
      // Only say the number can't be tapped when the page actually shows a number.
      signals.telLink = findings.telLink ? true : findings.phoneShown ? false : undefined;
      signals.copyrightYear = findings.copyrightYear;
      signals.parked = findings.parked;
      signals.flash = findings.flash;
      signals.frames = findings.frames;
      signals.oldBuilder = findings.oldBuilder;
      if (findings.closedNotice) signals.closed = "website says the business has closed";
      else if (findings.parked) signals.closed = "website address is parked or for sale";

      // No email on the homepage? Try the contact page once (not worth it for a closed business).
      if (!signals.closed && !findings.emails.length && findings.contactUrl && robotsAllows(disallow, new URL(findings.contactUrl).pathname)) {
        await sleep(1000);
        const contact = await attempt(findings.contactUrl);
        if ("page" in contact && contact.page.status < 400) {
          const more = analyzeHtml(contact.page.text, contact.page.url, now.getFullYear());
          findings.emails = more.emails;
          if (!findings.hours.length) findings.hours = more.hours;
        }
      }
    }
  }

  // A closed business is skipped, so don't wait for its speed test.
  if (signals.closed) {
    speed.catch(() => {});
    return { signals, enrichment };
  }

  const ps = await speed;
  if (ps.performance !== undefined && !signals.parked && signals.reachable !== false) signals.pagespeedMobile = ps.performance;
  // PageSpeed runs the page's scripts, so it also sees a phone layout added by JavaScript,
  // which our plain HTML read can miss. Trust it when it finds one.
  if (ps.viewport === true || (signals.viewport === undefined && ps.viewport !== undefined)) signals.viewport = ps.viewport;

  if (findings) {
    enrichment.brandColor = findings.brandColor;
    enrichment.emails = findings.emails;
    enrichment.socials = findings.socials;
    enrichment.hours = findings.hours;
  }
  return { signals, enrichment };
}
