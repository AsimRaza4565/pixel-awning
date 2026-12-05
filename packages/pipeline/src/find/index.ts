import { randomUUID } from "node:crypto";
import { createSearch, finishSearch, insertLeads, isSuppressed, type Sql } from "@pixel-awning/shared/db";
import { NICHES, type NicheId } from "@pixel-awning/shared/niches";
import type { Lead } from "@pixel-awning/shared/schema";
import { previewSlug } from "@pixel-awning/shared/slug";
import { geocodeCity } from "./geocode";
import { findPlaces, placeToLead } from "./overture";

export interface SearchOutcome {
  searchId: string;
  area: string;
  matched: number;
  added: number;
}

/** Find businesses of one niche in one US city and store the new ones as leads. */
export async function runSearch(sql: Sql, niche: NicheId, location: string, limit = 50): Promise<SearchOutcome> {
  const searchId = randomUUID().slice(0, 8);
  await createSearch(sql, searchId, niche, location);
  try {
    const area = await geocodeCity(location);
    // Ask for extra rows: some get dropped (chains, no street, already stored, suppressed).
    const rows = await findPlaces(area, NICHES[niche].overtureCategories, limit * 4);
    const leads: Lead[] = [];
    for (const row of rows) {
      const lead = placeToLead(row, niche, area);
      if (!lead || (await isSuppressed(sql, lead.email, lead.website))) continue;
      leads.push(lead);
    }
    const added = await insertLeads(
      sql,
      leads.slice(0, limit).map((lead) => ({ lead, slug: previewSlug(lead.name, lead.id) })),
      searchId,
    );
    await finishSearch(sql, searchId, added);
    return { searchId, area: area.name, matched: leads.length, added };
  } catch (err) {
    await finishSearch(sql, searchId, 0, (err as Error).message);
    throw err;
  }
}
