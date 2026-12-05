import { randomUUID } from "node:crypto";
import { createSearch, finishSearch, insertLeads, isSuppressed, knownLeads, leadCountInRegion, type Sql } from "@pixel-awning/shared/db";
import { NICHES, type NicheId } from "@pixel-awning/shared/niches";
import type { Lead } from "@pixel-awning/shared/schema";
import { previewSlug } from "@pixel-awning/shared/slug";
import { geocodeCity } from "./geocode";
import { findPlaces, placeToLead } from "./overture";

export interface SearchOutcome {
  searchId: string;
  area: string;
  matched: number;
  /** Already in the list (any status), so not added again. */
  skipped: number;
  added: number;
}

/** Find businesses of one niche in one US city and store the new ones as leads. */
export async function runSearch(sql: Sql, niche: NicheId, location: string, limit = 50): Promise<SearchOutcome> {
  const searchId = randomUUID().slice(0, 8);
  await createSearch(sql, searchId, niche, location);
  try {
    const area = await geocodeCity(location);
    // Ask for extra rows: some get dropped (chains, no street, suppressed), and businesses
    // already in the list are skipped, so look further the more leads this state has.
    const stored = area.region ? await leadCountInRegion(sql, area.region) : 0;
    const rows = await findPlaces(area, NICHES[niche].overtureCategories, limit * 4 + stored);
    const candidates = rows.map((row) => placeToLead(row, niche, area)).filter((l): l is Lead => Boolean(l));
    const known = await knownLeads(sql, candidates);
    const fresh: Lead[] = [];
    for (const lead of candidates) {
      if (fresh.length >= limit) break;
      if (known.has(lead.id) || (await isSuppressed(sql, lead.email, lead.website))) continue;
      fresh.push(lead);
    }
    const added = await insertLeads(
      sql,
      fresh.map((lead) => ({ lead, slug: previewSlug(lead.name, lead.id) })),
      searchId,
    );
    await finishSearch(sql, searchId, added);
    return { searchId, area: area.name, matched: candidates.length, skipped: known.size, added };
  } catch (err) {
    await finishSearch(sql, searchId, 0, (err as Error).message);
    throw err;
  }
}
