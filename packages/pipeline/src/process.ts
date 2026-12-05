import { getLead, saveCheck, saveSite, setStatus, type LeadRecord, type Sql } from "@pixel-awning/shared/db";
import type { CopyOverride, Enrichment, SiteSignals } from "@pixel-awning/shared/schema";
import { checkWebsite } from "./check";
import { buildSiteConfig } from "./generate/build-config";
import { scoreLead } from "./score/scorer";

/** Score a lead from known signals and (re)build its demo. No network. */
export async function finishLead(sql: Sql, record: LeadRecord, signals: SiteSignals, enrichment: Enrichment): Promise<void> {
  const { score, reasons } = scoreLead(record.lead, signals);
  const site = buildSiteConfig({ ...record, enrichment }, { override: record.copy });
  await saveCheck(sql, record.lead.id, {
    signals,
    enrichment,
    score,
    scoreReasons: reasons,
    site,
    checkState: "done",
  });
}

/** Check a lead's website, score it and build its demo. */
export async function processLead(sql: Sql, id: string): Promise<LeadRecord> {
  const record = await getLead(sql, id);
  if (!record) throw new Error(`No lead "${id}"`);
  try {
    const { signals, enrichment } = record.lead.website
      ? await checkWebsite(record.lead.website)
      : {
          signals: { checkedAt: new Date().toISOString(), hasWebsite: false } satisfies SiteSignals,
          enrichment: { fetchedAt: new Date().toISOString(), menuItems: [], emails: [], socials: [], hours: [] } satisfies Enrichment,
        };
    if (signals.closed) {
      // Looks closed: keep the record (so later searches don't add it again) but take it
      // off the active list and don't spend time building a demo.
      await saveCheck(sql, id, { signals, enrichment, scoreReasons: [], checkState: "done" });
      if (record.status === "new") await setStatus(sql, id, "skipped", `Looks closed: ${signals.closed}`);
    } else {
      await finishLead(sql, record, signals, enrichment);
    }
  } catch (err) {
    await saveCheck(sql, id, {
      signals: record.signals,
      enrichment: record.enrichment,
      score: record.score,
      scoreReasons: record.scoreReasons,
      site: record.site,
      checkState: "error",
      checkError: (err as Error).message.slice(0, 300),
    });
  }
  return (await getLead(sql, id))!;
}

/** Apply edited wording (or a theme change) and rebuild the demo. */
export async function updateCopy(sql: Sql, id: string, copy: CopyOverride): Promise<LeadRecord> {
  const record = await getLead(sql, id);
  if (!record) throw new Error(`No lead "${id}"`);
  const site = buildSiteConfig(record, { override: copy });
  await saveSite(sql, id, site, copy);
  return (await getLead(sql, id))!;
}
