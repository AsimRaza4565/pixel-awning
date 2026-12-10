import type { ScoreReason } from "@pixel-awning/shared/db";
import type { Lead, SiteSignals } from "@pixel-awning/shared/schema";

export interface ScoreResult {
  score: number;
  reasons: ScoreReason[];
}

/**
 * Bump this whenever the points below change: saved leads are then re-scored from their
 * stored signals (no website visits) the next time the dashboard opens.
 */
export const SCORE_VERSION = 3;

/**
 * A 0–100 "needs a new website" score with the reasons behind it. The reasons are
 * written as true, specific, polite observations because outreach emails quote them,
 * each written to follow "Your" ("Your website…", "Your phone number…") as emails list them.
 *
 * Leads are listed from 40 (MIN_LEAD_SCORE), so the points are set so that 40 means
 * real work is needed:
 *   - a broken site (didn't load, security warning, parked)          40 on its own
 *   - a serious problem: not built for phones, or Flash              30
 *   - frames, a discontinued site builder, or no https               20
 *   - very slow on phones 15 (slow 10); footer 6+ years old 15 (3+: 10); no tap-to-call 10
 * A modern site that's merely slow, or has an old footer, stays below 40.
 */
export function scoreLead(lead: Lead, s: SiteSignals, year = new Date().getFullYear()): ScoreResult {
  if (!s.hasWebsite) {
    return { score: 100, reasons: [{ points: 100, reason: "doesn't have a website yet" }] };
  }

  const reasons: ScoreReason[] = [];
  const add = (points: number, reason: string) => reasons.push({ points, reason });

  if (s.reachable === false) add(40, "website didn't load when I tried it");
  else if (s.sslError) add(40, "website shows a security warning in the browser");
  else if (s.parked) add(40, "web address shows a parked domain page instead of your site");
  else {
    if (s.viewport === false) add(30, "website isn't set up for phones, so it shows up tiny on mobile");
    if (s.flash) add(30, "website relies on Flash, which no browser can play anymore");
    else if (s.frames) add(20, "website is built with frames, an old technique that breaks on phones and in Google search");
    if (s.oldBuilder) add(20, `website was made with ${s.oldBuilder}, a tool that was discontinued years ago`);
    if (s.https === false) add(20, "website isn't on a secure (https) connection, so browsers mark it \"Not secure\"");
    if (s.pagespeedMobile !== undefined && s.pagespeedMobile < 50) {
      const ps = Math.round(s.pagespeedMobile);
      if (ps < 25) add(15, `website loads very slowly on phones (Google's mobile speed score: ${ps}/100)`);
      else add(10, `website loads slowly on phones (Google's mobile speed score: ${ps}/100)`);
    }
    if (s.copyrightYear !== undefined && s.copyrightYear <= year - 3) {
      add(s.copyrightYear <= year - 6 ? 15 : 10, `website footer still says © ${s.copyrightYear}`);
    }
    if (s.telLink === false) add(10, "phone number isn't tap-to-call on mobile");
  }

  const score = Math.min(100, reasons.reduce((sum, r) => sum + r.points, 0));

  // A note for you, not a website problem: busy, well-reviewed businesses can afford the
  // work. It doesn't change the score, so it can't lift a fine website onto the list.
  if (reasons.length > 0 && (lead.rating ?? 0) >= 4.3 && (lead.reviewCount ?? 0) >= 100) {
    reasons.push({ points: 0, reason: `well reviewed (${lead.rating}★ from ${lead.reviewCount} reviews)`, bonus: true });
  }

  return { score, reasons };
}
