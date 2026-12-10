import { beforeAll, describe, expect, it } from "vitest";
import {
  ACTIVE_VIEWS,
  getDb,
  getMarker,
  getSettings,
  insertLeads,
  leadCounts,
  listLeads,
  saveCheck,
  setStatus,
  type Sql,
} from "@pixel-awning/shared/db";
import type { Lead, SiteSignals } from "@pixel-awning/shared/schema";
import { rescoreIfOutdated } from "../src/process";
import { SCORE_VERSION } from "../src/score/scorer";

const lead = (id: string, email?: string): Lead => ({
  id,
  source: "manual",
  name: id,
  niche: "restaurant",
  category: "diner",
  address: { street: "1 Main St", city: "Austin", region: "TX", country: "US" },
  website: `https://${id}.example/`,
  email,
  socials: [],
  hours: [],
});

const signals = (s: Partial<SiteSignals> = {}): SiteSignals => ({
  checkedAt: "2026-12-05T00:00:00Z",
  hasWebsite: true,
  reachable: true,
  https: true,
  viewport: true,
  telLink: true,
  ...s,
});

const enrichment = { fetchedAt: "2026-12-05T00:00:00Z", menuItems: [], emails: [], socials: [], hours: [] };

let sql: Sql;

/** Store a checked lead with the score given, as if an older version of the scorer saved it. */
async function checked(id: string, score: number, s: SiteSignals, email?: string) {
  await insertLeads(sql, [{ lead: lead(id, email), slug: `${id}-x1` }], "s1");
  await saveCheck(sql, id, { signals: s, enrichment, score, scoreReasons: [], checkState: "done" });
}

beforeAll(async () => {
  delete process.env.DATABASE_URL;
  delete process.env.POSTGRES_URL;
  process.env.PGLITE_DIR = "memory://";
  sql = await getDb();
  await sql.query("INSERT INTO searches (id, niche, location) VALUES ('s1', 'restaurant', 'Austin, TX')");

  // Old saved scores; the rescore below replaces them from the signals.
  await checked("broken", 0, signals({ reachable: false }));
  await checked("old-site", 0, signals({ viewport: false, telLink: false }), "joe@old-site.example");
  await checked("old-site-no-email", 0, signals({ viewport: false, telLink: false }));
  await checked("slow-modern", 90, signals({ pagespeedMobile: 30 }));
  await checked("talking", 0, signals({ pagespeedMobile: 30 }));
  await setStatus(sql, "talking", "contacted");
  await insertLeads(sql, [{ lead: lead("pending"), slug: "pending-x1" }], "s1");
  await insertLeads(sql, [{ lead: lead("closed"), slug: "closed-x1" }], "s1");
  await saveCheck(sql, "closed", { signals: signals({ closed: "website says the business has closed" }), enrichment, scoreReasons: [], checkState: "done" });
  await setStatus(sql, "closed", "skipped");
}, 60_000); // starting an in-memory Postgres can take over 10 s on a busy machine

describe("listing leads from 40 points", () => {
  it("re-scores saved leads once when the rules change, without touching closed ones", async () => {
    expect(await rescoreIfOutdated(sql)).toBe(5);
    expect(await getMarker(sql, "scoreVersion")).toBe(String(SCORE_VERSION));
    expect(await rescoreIfOutdated(sql)).toBe(5); // same run, shared
    const closed = (await listLeads(sql, { views: ["skipped"] }))[0]!;
    expect(closed.score).toBeUndefined();
  });

  it("lists only new leads scoring 40+, plus the ones you're talking to", async () => {
    const active = await listLeads(sql, { views: ACTIVE_VIEWS });
    // Highest score first; on a tie, the one with an email comes first.
    expect(active.map((r) => [r.lead.id, r.score])).toEqual([
      ["old-site", 40],
      ["broken", 40],
      ["old-site-no-email", 40],
      ["talking", 10],
    ]);
  });

  it("keeps low and unchecked leads in their own views", async () => {
    expect((await listLeads(sql, { views: ["low"] })).map((r) => r.lead.id)).toEqual(["slow-modern"]);
    expect((await listLeads(sql, { views: ["unchecked"] })).map((r) => r.lead.id)).toEqual(["pending"]);
  });

  it("counts each view, in step with the lists", async () => {
    expect(await leadCounts(sql)).toEqual({ new: 3, contacted: 1, low: 1, unchecked: 1, skipped: 1 });
    expect(await leadCounts(sql, "no-such-search")).toEqual({});
  });

  it("keeps its bookkeeping out of the owner's settings", async () => {
    expect(Object.keys(await getSettings(sql))).not.toContain("_scoreVersion");
  });
});
