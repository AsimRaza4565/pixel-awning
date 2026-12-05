import { config } from "@glowup/shared/config";
import { listLeads, type Db } from "@glowup/shared/db";
import { LEAD_STATUSES } from "@glowup/shared/schema";

function table(rows: string[][]): string {
  const widths = rows[0]!.map((_, i) => Math.max(...rows.map((r) => r[i]!.length)));
  const line = (r: string[]) => r.map((c, i) => c.padEnd(widths[i]!)).join("  ").trimEnd();
  return [line(rows[0]!), widths.map((w) => "-".repeat(w)).join("  "), ...rows.slice(1).map(line)].join("\n");
}

export function report(db: Db): void {
  const records = listLeads(db);
  if (records.length === 0) {
    console.log("report: no leads yet. Try: pnpm all --mock");
    return;
  }

  const counts = LEAD_STATUSES.map((s) => [s, records.filter((r) => r.status === s).length] as const)
    .filter(([, n]) => n > 0)
    .map(([s, n]) => `${s} ${n}`)
    .join(" · ");

  console.log(`\n${records.length} leads: ${counts}\n`);
  console.log(
    table([
      ["Score", "Business", "City", "Status", "Preview"],
      ...records.map((r) => [
        r.score === undefined ? "–" : String(r.score),
        r.lead.name,
        `${r.lead.address.city}, ${r.lead.address.region}`,
        r.status,
        `${config.PREVIEW_BASE_URL}/${r.slug}/`,
      ]),
    ]),
  );
  console.log("");
}
