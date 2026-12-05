import type { ScoreReason } from "@pixel-awning/shared/db";
import type { Lead, SiteSignals } from "@pixel-awning/shared/schema";

export interface ScoreResult {
  score: number;
  reasons: ScoreReason[];
}

/**
 * A 0–100 "needs a new website" score with the reasons behind it. The reasons are
 * written as true, specific, polite observations because outreach emails quote them.
 */
export function scoreLead(lead: Lead, s: SiteSignals, year = new Date().getFullYear()): ScoreResult {
  if (!s.hasWebsite) {
    return { score: 100, reasons: [{ points: 100, reason: "doesn't have a website yet" }] };
  }

  const reasons: ScoreReason[] = [];
  const add = (points: number, reason: string, bonus = false) =>
    reasons.push(bonus ? { points, reason, bonus } : { points, reason });

  if (s.reachable === false) add(40, "website didn't load when I tried it");
  else if (s.sslError) add(40, "website shows a security warning in the browser");
  else if (s.parked) add(40, "web address shows a parked domain page instead of your site");

  if (s.reachable !== false && !s.sslError && !s.parked) {
    if (s.https === false) add(15, "website isn't on a secure (https) connection, so browsers mark it \"Not secure\"");
    if (s.viewport === false) add(20, "website isn't set up for phones, so it shows up tiny on mobile");
    else if (s.pagespeedMobile !== undefined && s.pagespeedMobile < 30) add(20, "website is hard to use on phones");
    if (s.pagespeedMobile !== undefined && s.pagespeedMobile < 50) add(15, `website loads slowly on phones (Google's mobile speed score: ${Math.round(s.pagespeedMobile)}/100)`);
    if (s.copyrightYear !== undefined && s.copyrightYear <= year - 3) add(10, `website footer still says © ${s.copyrightYear}`);
    if (s.telLink === false) add(10, "phone number on your website can't be tapped to call");
  }

  // Busy, well-reviewed businesses can afford the work and have the most to gain.
  if (reasons.length > 0 && (lead.rating ?? 0) >= 4.3 && (lead.reviewCount ?? 0) >= 100) {
    add(10, `well reviewed (${lead.rating}★ from ${lead.reviewCount} reviews)`, true);
  }

  const score = Math.min(100, reasons.reduce((sum, r) => sum + r.points, 0));
  return { score, reasons };
}
