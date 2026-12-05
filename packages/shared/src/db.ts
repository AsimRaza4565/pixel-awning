import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DB_PATH } from "./paths";
import {
  EnrichmentSchema,
  LeadSchema,
  LeadStatusSchema,
  SiteSignalsSchema,
  type Enrichment,
  type Lead,
  type LeadStatus,
  type SiteSignals,
} from "./schema";

/** Each entry runs once, in order; PRAGMA user_version records how many have run. */
const MIGRATIONS: string[] = [
  `CREATE TABLE leads (
     id            TEXT PRIMARY KEY,
     slug          TEXT NOT NULL UNIQUE,
     source        TEXT NOT NULL,
     niche         TEXT NOT NULL,
     name          TEXT NOT NULL,
     city          TEXT NOT NULL,
     region        TEXT NOT NULL,
     data          TEXT NOT NULL,
     enrichment    TEXT,
     signals       TEXT,
     score         INTEGER,
     score_reasons TEXT,
     status        TEXT NOT NULL DEFAULT 'found',
     created_at    TEXT NOT NULL,
     updated_at    TEXT NOT NULL
   );
   CREATE INDEX leads_status ON leads(status);
   CREATE TABLE events (
     id      INTEGER PRIMARY KEY AUTOINCREMENT,
     lead_id TEXT NOT NULL REFERENCES leads(id),
     type    TEXT NOT NULL,
     note    TEXT,
     at      TEXT NOT NULL
   );
   CREATE TABLE suppression (
     value  TEXT PRIMARY KEY,
     reason TEXT,
     at     TEXT NOT NULL
   );`,
];

export type Db = DatabaseSync;

export function openDb(file: string = DB_PATH): Db {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  migrate(db);
  return db;
}

function migrate(db: Db): void {
  const row = db.prepare("PRAGMA user_version").get() as { user_version: number };
  for (let v = row.user_version; v < MIGRATIONS.length; v++) {
    db.exec("BEGIN");
    try {
      db.exec(MIGRATIONS[v]!);
      db.exec(`PRAGMA user_version = ${v + 1}`);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }
}

const now = () => new Date().toISOString();

export interface ScoreReason {
  points: number;
  reason: string;
}

export interface LeadRecord {
  lead: Lead;
  slug: string;
  enrichment?: Enrichment;
  signals?: SiteSignals;
  score?: number;
  scoreReasons: ScoreReason[];
  status: LeadStatus;
  createdAt: string;
  updatedAt: string;
}

interface LeadRow {
  id: string;
  slug: string;
  data: string;
  enrichment: string | null;
  signals: string | null;
  score: number | null;
  score_reasons: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

function toRecord(row: LeadRow): LeadRecord {
  return {
    lead: LeadSchema.parse(JSON.parse(row.data)),
    slug: row.slug,
    enrichment: row.enrichment ? EnrichmentSchema.parse(JSON.parse(row.enrichment)) : undefined,
    signals: row.signals ? SiteSignalsSchema.parse(JSON.parse(row.signals)) : undefined,
    score: row.score ?? undefined,
    scoreReasons: row.score_reasons ? (JSON.parse(row.score_reasons) as ScoreReason[]) : [],
    status: LeadStatusSchema.parse(row.status),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Insert a lead, or refresh its facts if it already exists. Returns true if it was new. */
export function upsertLead(db: Db, lead: Lead, slug: string): boolean {
  const existing = db.prepare("SELECT id FROM leads WHERE id = ?").get(lead.id);
  const t = now();
  if (existing) {
    db.prepare("UPDATE leads SET data = ?, name = ?, city = ?, region = ?, updated_at = ? WHERE id = ?").run(
      JSON.stringify(lead),
      lead.name,
      lead.address.city,
      lead.address.region,
      t,
      lead.id,
    );
    return false;
  }
  db.prepare(
    `INSERT INTO leads (id, slug, source, niche, name, city, region, data, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(lead.id, slug, lead.source, lead.niche, lead.name, lead.address.city, lead.address.region, JSON.stringify(lead), t, t);
  addEvent(db, lead.id, "found", lead.source);
  return true;
}

export function getLead(db: Db, idOrSlug: string): LeadRecord | undefined {
  const row = db.prepare("SELECT * FROM leads WHERE id = ? OR slug = ?").get(idOrSlug, idOrSlug) as
    | LeadRow
    | undefined;
  return row ? toRecord(row) : undefined;
}

export function listLeads(db: Db, opts: { minScore?: number; statuses?: LeadStatus[] } = {}): LeadRecord[] {
  const rows = db.prepare("SELECT * FROM leads ORDER BY score DESC NULLS LAST, name").all() as unknown as LeadRow[];
  return rows
    .map(toRecord)
    .filter((r) => opts.minScore === undefined || r.score === undefined || r.score >= opts.minScore)
    .filter((r) => !opts.statuses || opts.statuses.includes(r.status));
}

export function setEnrichment(db: Db, id: string, enrichment: Enrichment): void {
  db.prepare("UPDATE leads SET enrichment = ?, updated_at = ? WHERE id = ?").run(JSON.stringify(enrichment), now(), id);
}

export function setSignals(db: Db, id: string, signals: SiteSignals): void {
  db.prepare("UPDATE leads SET signals = ?, updated_at = ? WHERE id = ?").run(JSON.stringify(signals), now(), id);
}

export function setScore(db: Db, id: string, score: number, reasons: ScoreReason[]): void {
  db.prepare("UPDATE leads SET score = ?, score_reasons = ?, updated_at = ? WHERE id = ?").run(
    score,
    JSON.stringify(reasons),
    now(),
    id,
  );
}

export function setStatus(db: Db, id: string, status: LeadStatus, note?: string): void {
  db.prepare("UPDATE leads SET status = ?, updated_at = ? WHERE id = ?").run(status, now(), id);
  addEvent(db, id, `status:${status}`, note);
}

export function addEvent(db: Db, leadId: string, type: string, note?: string): void {
  db.prepare("INSERT INTO events (lead_id, type, note, at) VALUES (?, ?, ?, ?)").run(leadId, type, note ?? null, now());
}

/** Suppress an email address or a whole domain (e.g. "example.com"). */
export function suppress(db: Db, value: string, reason?: string): void {
  db.prepare("INSERT OR REPLACE INTO suppression (value, reason, at) VALUES (?, ?, ?)").run(
    value.trim().toLowerCase(),
    reason ?? null,
    now(),
  );
}

export function isSuppressed(db: Db, email: string | undefined, website?: string): boolean {
  const values: string[] = [];
  if (email) {
    const e = email.trim().toLowerCase();
    values.push(e, e.split("@")[1] ?? "");
  }
  if (website) {
    try {
      values.push(new URL(website).hostname.replace(/^www\./, ""));
    } catch {
      /* not a URL */
    }
  }
  const stmt = db.prepare("SELECT 1 FROM suppression WHERE value = ?");
  return values.filter(Boolean).some((v) => stmt.get(v));
}
