import { z } from "zod";
import { getLead, insertLeads, type Sql } from "@pixel-awning/shared/db";
import { EnrichmentSchema, LeadSchema } from "@pixel-awning/shared/schema";
import { previewSlug } from "@pixel-awning/shared/slug";
import fixtures from "../fixtures/restaurants.json";
import { finishLead } from "./process";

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

/** Load the eight fictional restaurants, with ready-made site checks. No network. */
export async function loadSampleData(sql: Sql): Promise<number> {
  const items = FixtureSchema.parse(fixtures);
  const added = await insertLeads(
    sql,
    items.map((f) => ({ lead: f.lead, slug: previewSlug(f.lead.name, f.lead.id) })),
  );
  for (const f of items) {
    const record = await getLead(sql, f.lead.id);
    if (!record || record.checkState !== "pending") continue;
    await finishLead(sql, record, { checkedAt: f.enrichment.fetchedAt, hasWebsite: true, reachable: true, ...f.site }, f.enrichment);
  }
  return added;
}
