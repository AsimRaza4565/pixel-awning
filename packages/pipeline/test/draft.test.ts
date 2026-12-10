import { describe, expect, it } from "vitest";
import type { LeadRecord } from "@pixel-awning/shared/db";
import type { Lead, Settings, SiteSignals } from "@pixel-awning/shared/schema";
import { buildDraft, MAX_ISSUES } from "../src/outreach/draft";
import { scoreLead } from "../src/score/scorer";

const now = new Date("2026-12-10T12:00:00Z");

const lead: Lead = {
  id: "t1",
  source: "manual",
  name: "Rosa's Tacos",
  niche: "restaurant",
  category: "taco restaurant",
  address: { street: "1 Main St", city: "Austin", region: "TX", country: "US" },
  website: "http://www.rosastacos.example/",
  email: "rosa@rosastacos.example",
  socials: [],
  hours: [],
  rating: 4.8,
  reviewCount: 640,
};

const settings: Settings = {
  senderName: "Sam",
  studioName: "Pixel Awning",
  senderEmail: "sam@example.com",
  senderAddress: "1 Studio Way, Austin, TX 78701",
  priceOneTime: "$149",
  priceMonthly: "",
};

const signals = (s: Partial<SiteSignals>): SiteSignals => ({
  checkedAt: "2026-12-08T00:00:00Z",
  hasWebsite: true,
  reachable: true,
  https: true,
  viewport: true,
  telLink: true,
  ...s,
});

/** A lead record scored by the real scorer from these signals, as the pipeline saves it. */
function record(s: Partial<SiteSignals>): LeadRecord {
  const sig = signals(s);
  const { score, reasons } = scoreLead(lead, sig, 2026);
  return { lead, slug: "rosas-tacos-x1", signals: sig, score, scoreReasons: reasons, checkState: "done", status: "new", createdAt: "", updatedAt: "" };
}

const draft = (s: Partial<SiteSignals>) => buildDraft(record(s), settings, "https://demo.example/d/rosas-tacos-x1", now);

describe("buildDraft", () => {
  it("lists every real problem found, most serious first, naming their site", () => {
    const d = draft({ viewport: false, https: false, telLink: false });
    expect(d.issues).toEqual([
      "website isn't set up for phones, so it shows up tiny on mobile",
      'website isn\'t on a secure (https) connection, so browsers mark it "Not secure"',
      "phone number isn't tap-to-call on mobile",
    ]);
    expect(d.body).toContain("took a look at your website (rosastacos.example). A few things stood out:\n");
    expect(d.body).toContain("- Your website isn't set up for phones, so it shows up tiny on mobile\n");
    expect(d.body).toContain('- Your website isn\'t on a secure (https) connection, so browsers mark it "Not secure"\n');
    expect(d.body).toContain("- Your phone number isn't tap-to-call on mobile\n");
    expect(d.body).toContain("a fresh, phone-friendly site that fixes these:\nhttps://demo.example/d/rosas-tacos-x1");
    expect(d.missing).toEqual([]);
  });

  it("quotes the specifics: the speed score and the footer year", () => {
    const d = draft({ viewport: false, pagespeedMobile: 18, copyrightYear: 2016 });
    expect(d.body).toContain("Google's mobile speed score: 18/100");
    expect(d.body).toContain("Your website footer still says © 2016");
  });

  it(`keeps to the ${MAX_ISSUES} most serious problems`, () => {
    const d = draft({ viewport: false, https: false, flash: true, pagespeedMobile: 10, copyrightYear: 2012, telLink: false });
    expect(d.issues).toHaveLength(MAX_ISSUES);
    expect(d.issues[0]).toMatch(/^website isn't set up for phones/);
    expect(d.issues[1]).toMatch(/^website relies on Flash/);
    expect(d.body).not.toContain("tap-to-call");
  });

  it("puts a single problem in one sentence", () => {
    const d = draft({ reachable: false });
    expect(d.body).toContain("One thing stood out: your website didn't load when I tried it.");
    expect(d.body).toContain("site that fixes that:");
  });

  it("never mentions the well-reviewed note, which isn't a problem with their site", () => {
    const d = draft({ viewport: false, telLink: false });
    expect(record({ viewport: false }).scoreReasons.some((r) => r.bonus)).toBe(true);
    expect(d.body).not.toMatch(/review/i);
  });

  it("isn't ready to send without a real problem to mention", () => {
    const d = draft({});
    expect(d.issues).toEqual([]);
    expect(d.missing).toContain("a real problem found on their website to mention");
    expect(d.body).not.toContain("stood out");
  });

  it("asks for a re-check when the check is old", () => {
    const d = buildDraft({ ...record({ viewport: false }), signals: signals({ viewport: false, checkedAt: "2026-10-01T00:00:00Z" }) }, settings, "https://x", now);
    expect(d.missing.join()).toContain("re-check the website");
  });

  it("still requires the sender's name, postal address and an email to write to", () => {
    const d = buildDraft({ ...record({ viewport: false }), lead: { ...lead, email: undefined } }, { ...settings, senderName: "", senderAddress: "" }, "https://x", now);
    expect(d.missing).toEqual(["your name", "your postal address", "an email address for this business"]);
    expect(d.body).toContain("Reply \"no\" and I won't contact you again.");
  });
});
