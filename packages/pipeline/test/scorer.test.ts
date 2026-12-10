import { describe, expect, it } from "vitest";
import type { Lead, SiteSignals } from "@pixel-awning/shared/schema";
import { MIN_LEAD_SCORE } from "@pixel-awning/shared/score";
import { scoreLead } from "../src/score/scorer";

const lead: Lead = {
  id: "t1",
  source: "mock",
  name: "Test Diner",
  niche: "restaurant",
  category: "diner",
  address: { street: "1 Main St", city: "Austin", region: "TX", country: "US" },
  socials: [],
  hours: [],
};

const good: SiteSignals = {
  checkedAt: "2026-12-05T00:00:00Z",
  hasWebsite: true,
  reachable: true,
  https: true,
  viewport: true,
  pagespeedMobile: 92,
  copyrightYear: 2026,
  telLink: true,
};

const score = (s: Partial<SiteSignals>, l: Lead = lead) => scoreLead(l, { ...good, ...s }, 2026).score;

describe("scoreLead", () => {
  it("gives 100 to a business with no website", () => {
    const r = scoreLead(lead, { checkedAt: "x", hasWebsite: false }, 2026);
    expect(r.score).toBe(100);
    expect(r.reasons).toHaveLength(1);
  });

  it("gives 0 to a modern, healthy site", () => {
    expect(scoreLead(lead, good, 2026)).toEqual({ score: 0, reasons: [] });
  });

  it("adds up each problem with a reason", () => {
    const r = scoreLead(lead, { ...good, https: false, viewport: false, pagespeedMobile: 31, copyrightYear: 2017, telLink: false }, 2026);
    expect(r.reasons.map((x) => x.points)).toEqual([30, 20, 10, 15, 10]);
    expect(r.score).toBe(85);
    expect(r.reasons.some((x) => x.reason.includes("© 2017"))).toBe(true);
  });

  it("weighs an old footer by its age, from three years", () => {
    expect(score({ copyrightYear: 2024 })).toBe(0);
    expect(score({ copyrightYear: 2023 })).toBe(10);
    expect(score({ copyrightYear: 2021 })).toBe(10);
    expect(score({ copyrightYear: 2020 })).toBe(15);
  });

  it("counts slowness once, and never claims more than that it's slow", () => {
    expect(score({ pagespeedMobile: 50 })).toBe(0);
    expect(score({ pagespeedMobile: 49 })).toBe(10);
    expect(score({ pagespeedMobile: 24 })).toBe(15);
    const reasons = scoreLead(lead, { ...good, pagespeedMobile: 5 }, 2026).reasons.map((r) => r.reason);
    expect(reasons).toEqual(["website loads very slowly on phones (Google's mobile speed score: 5/100)"]);
  });

  it("scores signs of a very old site", () => {
    expect(score({ flash: true })).toBe(30);
    expect(score({ frames: true })).toBe(20);
    expect(score({ flash: true, frames: true })).toBe(30); // one old-technique reason, not two
    const r = scoreLead(lead, { ...good, oldBuilder: "Microsoft FrontPage" }, 2026);
    expect(r.score).toBe(20);
    expect(r.reasons[0]!.reason).toBe("website was made with Microsoft FrontPage, a tool that was discontinued years ago");
  });

  it("scores a dead site without piling on checks it couldn't run", () => {
    const r = scoreLead(lead, { ...good, reachable: false, https: false, viewport: false }, 2026);
    expect(r.score).toBe(40);
    expect(r.reasons).toHaveLength(1);
  });

  it("notes a well-reviewed business without changing its score", () => {
    const popular = { ...lead, rating: 4.7, reviewCount: 812 };
    const r = scoreLead(popular, { ...good, https: false }, 2026);
    expect(r.score).toBe(20);
    expect(r.reasons.at(-1)).toEqual({ points: 0, reason: "well reviewed (4.7★ from 812 reviews)", bonus: true });
    expect(scoreLead(popular, good, 2026)).toEqual({ score: 0, reasons: [] });
  });

  it("caps the score at 100", () => {
    expect(score({ https: false, viewport: false, flash: true, oldBuilder: "Apple iWeb", pagespeedMobile: 10, copyrightYear: 2010, telLink: false })).toBe(100);
  });

  // The listing line: 40 should mean the site needs real work.
  describe(`the ${MIN_LEAD_SCORE}-point listing line`, () => {
    it.each<[string, Partial<SiteSignals>]>([
      ["a site that doesn't load", { reachable: false }],
      ["a site with a security warning", { sslError: true }],
      ["a site not built for phones, with no tap-to-call", { viewport: false, telLink: false }],
      ["a site not built for phones, on plain http", { viewport: false, https: false }],
      ["a plain-http site with an old footer and no tap-to-call", { https: false, copyrightYear: 2022, telLink: false }],
      ["a Flash site with no tap-to-call", { flash: true, telLink: false }],
    ])("lists %s", (_, s) => {
      expect(score(s)).toBeGreaterThanOrEqual(MIN_LEAD_SCORE);
    });

    it.each<[string, Partial<SiteSignals>]>([
      ["a modern site that's merely slow", { pagespeedMobile: 30 }],
      ["a modern site that's very slow, with no tap-to-call", { pagespeedMobile: 12, telLink: false }],
      ["a modern site with an old footer and no tap-to-call", { copyrightYear: 2019, telLink: false }],
      ["a slow site with a stale footer", { pagespeedMobile: 40, copyrightYear: 2022 }],
    ])("doesn't list %s", (_, s) => {
      expect(score(s)).toBeLessThan(MIN_LEAD_SCORE);
    });
  });
});
