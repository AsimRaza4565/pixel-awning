import { describe, expect, it } from "vitest";
import type { Lead, SiteSignals } from "@pixel-awning/shared/schema";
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
    expect(r.reasons.map((x) => x.points)).toEqual([15, 20, 15, 10, 10]);
    expect(r.score).toBe(70);
    expect(r.reasons.some((x) => x.reason.includes("© 2017"))).toBe(true);
  });

  it("only flags a copyright year three or more years old", () => {
    expect(scoreLead(lead, { ...good, copyrightYear: 2024 }, 2026).score).toBe(0);
    expect(scoreLead(lead, { ...good, copyrightYear: 2023 }, 2026).score).toBe(10);
  });

  it("scores a dead site without piling on checks it couldn't run", () => {
    const r = scoreLead(lead, { ...good, reachable: false, https: false, viewport: false }, 2026);
    expect(r.score).toBe(40);
    expect(r.reasons).toHaveLength(1);
  });

  it("adds a bonus for well-reviewed businesses, capped at 100", () => {
    const popular = { ...lead, rating: 4.7, reviewCount: 812 };
    expect(scoreLead(popular, { ...good, https: false }, 2026).score).toBe(25);
    expect(scoreLead(popular, good, 2026).score).toBe(0);
    const bad = { ...good, reachable: false, sslError: true };
    expect(scoreLead(popular, { ...bad }, 2026).score).toBe(50);
    const worst = scoreLead(popular, { ...good, https: false, viewport: false, pagespeedMobile: 10, copyrightYear: 2010, telLink: false }, 2026);
    expect(worst.score).toBe(80);
  });
});
