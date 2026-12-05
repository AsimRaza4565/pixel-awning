import { getLead, listLeads, setScore, type Db } from "@glowup/shared/db";
import { scoreLead } from "../score/scorer";

export function score(db: Db, opts: { slug?: string }): void {
  const records = opts.slug ? [getLead(db, opts.slug)].filter((r) => r !== undefined) : listLeads(db);
  if (opts.slug && records.length === 0) throw new Error(`No lead with slug or id "${opts.slug}".`);

  let scored = 0;
  let unchecked = 0;
  for (const r of records) {
    if (!r.signals) {
      unchecked++;
      continue;
    }
    const result = scoreLead(r.lead, r.signals);
    setScore(db, r.lead.id, result.score, result.reasons);
    scored++;
  }
  console.log(`score: ${scored} scored${unchecked ? `, ${unchecked} not checked yet` : ""}.`);
}
