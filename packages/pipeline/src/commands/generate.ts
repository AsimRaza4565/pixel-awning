import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { config } from "@glowup/shared/config";
import { listLeads, setStatus, type Db } from "@glowup/shared/db";
import { COPY_DIR, SITES_DIR } from "@glowup/shared/paths";
import { CopyOverrideSchema, type CopyOverride } from "@glowup/shared/schema";
import { buildSiteConfig } from "../generate/build-config";

function readOverride(slug: string): CopyOverride | undefined {
  const file = join(COPY_DIR, `${slug}.json`);
  if (!existsSync(file)) return undefined;
  const parsed = CopyOverrideSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.success) {
    throw new Error(`data/copy/${slug}.json is invalid:\n${parsed.error.message}`);
  }
  return parsed.data;
}

export function generate(db: Db, opts: { minScore: number }): void {
  mkdirSync(SITES_DIR, { recursive: true });
  const records = listLeads(db, { minScore: opts.minScore }).filter((r) => r.status !== "suppressed");

  let written = 0;
  const failures: string[] = [];
  for (const r of records) {
    try {
      const site = buildSiteConfig(r, { studioName: config.SENDER_BUSINESS, override: readOverride(r.slug) });
      writeFileSync(join(SITES_DIR, `${r.slug}.json`), `${JSON.stringify(site, null, 2)}\n`);
      if (r.status === "found") setStatus(db, r.lead.id, "demo_built");
      written++;
    } catch (err) {
      failures.push(`  ${r.lead.name}: ${(err as Error).message}`);
    }
  }
  console.log(`generate: ${written} demo configs written to data/sites/.`);
  if (failures.length) {
    console.log(`generate: ${failures.length} failed:\n${failures.join("\n")}`);
    process.exitCode = 1;
  }
}
