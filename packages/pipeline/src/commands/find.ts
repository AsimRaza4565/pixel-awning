import { readFileSync } from "node:fs";
import { z } from "zod";
import { setEnrichment, setSignals, upsertLead, type Db } from "@glowup/shared/db";
import { EnrichmentSchema, LeadSchema } from "@glowup/shared/schema";
import { previewSlug } from "@glowup/shared/slug";

const FixtureSchema = z.array(
  z.object({
    lead: LeadSchema,
    site: z.object({
      copyrightYear: z.number().int().optional(),
      https: z.boolean().optional(),
      viewport: z.boolean().optional(),
      telLink: z.boolean().optional(),
      pagespeedMobile: z.number().optional(),
    }),
    enrichment: EnrichmentSchema,
  }),
);

export interface FindOptions {
  mock: boolean;
  niche?: string;
  location?: string;
  limit: number;
}

export function find(db: Db, opts: FindOptions): void {
  if (!opts.mock) {
    throw new Error(
      "Real lead finding (Overture Maps) arrives in the next milestone. Run with --mock for now.",
    );
  }

  const url = new URL("../../fixtures/restaurants.json", import.meta.url);
  const fixtures = FixtureSchema.parse(JSON.parse(readFileSync(url, "utf8")));
  let added = 0;
  for (const f of fixtures.slice(0, opts.limit)) {
    if (upsertLead(db, f.lead, previewSlug(f.lead.name, f.lead.id))) added++;
    // In mock mode the site check and enrichment come with the fixture.
    setSignals(db, f.lead.id, {
      checkedAt: f.enrichment.fetchedAt,
      hasWebsite: Boolean(f.lead.website),
      reachable: true,
      ...f.site,
    });
    setEnrichment(db, f.lead.id, f.enrichment);
  }
  console.log(`find: ${fixtures.length} fictional restaurants loaded (${added} new).`);
}
