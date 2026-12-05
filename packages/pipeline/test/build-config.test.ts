import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { LeadRecord } from "@pixel-awning/shared/db";
import { EnrichmentSchema, LeadSchema, SiteConfigSchema } from "@pixel-awning/shared/schema";
import { previewSlug } from "@pixel-awning/shared/slug";
import { buildSiteConfig } from "../src/generate/build-config";

const fixtures = JSON.parse(readFileSync(new URL("../fixtures/restaurants.json", import.meta.url), "utf8")) as Array<{
  lead: unknown;
  enrichment: unknown;
}>;

function record(i: number, patch: Partial<LeadRecord> = {}): LeadRecord {
  const lead = LeadSchema.parse(fixtures[i]!.lead);
  return {
    lead,
    slug: previewSlug(lead.name, lead.id),
    enrichment: EnrichmentSchema.parse(fixtures[i]!.enrichment),
    scoreReasons: [],
    status: "new",
    checkState: "pending",
    createdAt: "",
    updatedAt: "",
    ...patch,
  };
}

const opts = { now: new Date("2026-12-05T00:00:00Z") };

describe("buildSiteConfig", () => {
  it("builds a valid config for every fixture", () => {
    for (let i = 0; i < fixtures.length; i++) {
      const site = buildSiteConfig(record(i), opts);
      expect(SiteConfigSchema.safeParse(site).success).toBe(true);
    }
  });

  it("uses only the business's real facts", () => {
    const r = record(0);
    const site = buildSiteConfig(r, opts);
    expect(site.businessName).toBe(r.lead.name);
    expect(site.address).toEqual(r.lead.address);
    expect(site.hours).toEqual(r.lead.hours);
    expect(site.services.map((s) => s.name)).toEqual(r.enrichment!.menuItems.map((m) => m.name));
    expect(site.primaryCta.href).toBe("tel:+15125550142");
    expect(site.reviews).toEqual([]);
    expect(site.provenance.heroHeadline).toBe("template");
    expect(site.provenance.businessName).toBe("source");
  });

  it("falls back to email when there is no phone", () => {
    const r = record(0);
    const site = buildSiteConfig({ ...r, lead: { ...r.lead, phone: undefined } }, opts);
    expect(site.primaryCta.href).toBe(`mailto:${r.lead.email}`);
  });

  it("writes neutral copy when nothing was found on the site", () => {
    const site = buildSiteConfig(record(1, { enrichment: undefined }), opts);
    expect(site.services).toEqual([]);
    expect(site.about).toContain("is a bakery at 2210 SE Alder St");
    expect(site.provenance.about).toBe("template");
  });

  it("applies a copy file and marks those fields", () => {
    const site = buildSiteConfig(record(2), { ...opts, override: { heroHeadline: "Hickory smoke since sunrise" } });
    expect(site.heroHeadline).toBe("Hickory smoke since sunrise");
    expect(site.provenance.heroHeadline).toBe("copy");
  });

  it("rejects copy that breaks the length limits", () => {
    expect(() => buildSiteConfig(record(2), { ...opts, override: { heroHeadline: "x".repeat(71) } })).toThrow();
  });
});
