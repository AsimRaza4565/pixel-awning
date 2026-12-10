import { parseArgs } from "node:util";
import { getDb, isListed, listLeads, pendingLeadIds } from "@pixel-awning/shared/db";
import { NICHE_IDS, type NicheId } from "@pixel-awning/shared/niches";
import { MIN_LEAD_SCORE } from "@pixel-awning/shared/score";
import { runSearch } from "./find";
import { processLead, rescoreIfOutdated } from "./process";

/**
 * Command-line access to the same steps as the dashboard, for local testing.
 *   pnpm cli find --location "Austin, TX" [--limit 20]
 *   pnpm cli check
 *   pnpm cli report        (listed leads, scoring MIN_LEAD_SCORE or more; --all for every lead)
 */
async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      location: { type: "string" },
      niche: { type: "string", default: "restaurant" },
      limit: { type: "string", default: "20" },
      all: { type: "boolean", default: false },
    },
  });
  const sql = await getDb();

  switch (positionals[0]) {
    case "find": {
      if (!values.location) throw new Error('Add --location "City, ST"');
      if (!NICHE_IDS.includes(values.niche as NicheId)) throw new Error(`--niche must be one of: ${NICHE_IDS.join(", ")}`);
      const t0 = Date.now();
      const r = await runSearch(sql, values.niche as NicheId, values.location, Number(values.limit));
      console.log(`${r.area}: ${r.matched} matched, ${r.skipped} already known, ${r.added} new leads (${((Date.now() - t0) / 1000).toFixed(0)}s).`);
      return;
    }
    case "check": {
      const ids = await pendingLeadIds(sql);
      for (const [i, id] of ids.entries()) {
        const r = await processLead(sql, id);
        const outcome =
          r.checkState !== "done"
            ? r.checkError
            : r.signals?.closed
              ? `skipped, looks closed (${r.signals.closed})`
              : `score ${r.score}${isListed(r.score) ? " · listed" : ` · below ${MIN_LEAD_SCORE}, not listed`}`;
        console.log(`${i + 1}/${ids.length} ${r.lead.name}: ${outcome}`);
      }
      return;
    }
    case "report": {
      const rescored = await rescoreIfOutdated(sql);
      if (rescored) console.log(`Re-scored ${rescored} saved leads with the current rules.\n`);
      const leads = await listLeads(sql, values.all ? {} : { views: ["new", "contacted", "replied", "won"] });
      for (const r of leads) {
        console.log(`${String(r.score ?? "–").padStart(3)}  ${r.status.padEnd(10)} ${r.lead.name} (${r.lead.address.city}) ${r.lead.email ?? r.enrichment?.emails[0] ?? ""}`);
      }
      if (!values.all) console.log(`\n${leads.length} listed (new leads scoring ${MIN_LEAD_SCORE}+, and those you've contacted). Add --all for every lead.`);
      return;
    }
    default:
      console.log("Commands: find --location \"City, ST\" [--limit 20] | check | report [--all]");
  }
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(`\n${(err as Error).message}\n`);
    process.exit(1);
  },
);
