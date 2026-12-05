import { getLead, setStatus, suppress, type Db } from "@glowup/shared/db";
import { LEAD_STATUSES, LeadStatusSchema } from "@glowup/shared/schema";

export function status(db: Db, slug: string | undefined, value: string | undefined, note?: string): void {
  if (!slug || !value) {
    throw new Error(`Usage: pnpm status <slug> <${LEAD_STATUSES.join("|")}> [--note "..."]`);
  }
  const record = getLead(db, slug);
  if (!record) throw new Error(`No lead with slug or id "${slug}".`);
  const next = LeadStatusSchema.parse(value);

  setStatus(db, record.lead.id, next, note);
  if (next === "suppressed") {
    const email = record.lead.email ?? record.enrichment?.emails[0];
    if (email) suppress(db, email, `status set by owner${note ? `: ${note}` : ""}`);
  }
  console.log(`status: ${record.lead.name} is now "${next}".`);
}
