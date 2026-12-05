import { parseArgs } from "node:util";
import { getDb, listLeads, pendingLeadIds } from "@pixel-awning/shared/db";
import { NICHE_IDS, type NicheId } from "@pixel-awning/shared/niches";
import { runSearch } from "./find";
import { processLead } from "./process";
import { loadSampleData } from "./sample";

/**
 * Command-line access to the same steps as the dashboard, for local testing.
 *   pnpm cli sample
 *   pnpm cli find --location "Austin, TX" [--limit 20]
 *   pnpm cli check
 *   pnpm cli report
 */
async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      location: { type: "string" },
      niche: { type: "string", default: "restaurant" },
      limit: { type: "string", default: "20" },
    },
  });
  const sql = await getDb();

  switch (positionals[0]) {
    case "sample":
      console.log(`Loaded ${await loadSampleData(sql)} sample restaurants.`);
      return;
    case "find": {
      if (!values.location) throw new Error('Add --location "City, ST"');
      if (!NICHE_IDS.includes(values.niche as NicheId)) throw new Error(`--niche must be one of: ${NICHE_IDS.join(", ")}`);
      const t0 = Date.now();
      const r = await runSearch(sql, values.niche as NicheId, values.location, Number(values.limit));
      console.log(`${r.area}: ${r.matched} matched, ${r.added} new leads (${((Date.now() - t0) / 1000).toFixed(0)}s).`);
      return;
    }
    case "check": {
      const ids = await pendingLeadIds(sql);
      for (const [i, id] of ids.entries()) {
        const r = await processLead(sql, id);
        console.log(`${i + 1}/${ids.length} ${r.lead.name}: ${r.checkState === "done" ? `score ${r.score}` : r.checkError}`);
      }
      return;
    }
    case "report":
      for (const r of await listLeads(sql)) {
        console.log(`${String(r.score ?? "–").padStart(3)}  ${r.status.padEnd(10)} ${r.lead.name} (${r.lead.address.city}) ${r.lead.email ?? r.enrichment?.emails[0] ?? ""}`);
      }
      return;
    default:
      console.log("Commands: sample | find --location \"City, ST\" [--limit 20] | check | report");
  }
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(`\n${(err as Error).message}\n`);
    process.exit(1);
  },
);
