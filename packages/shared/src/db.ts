import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import {
  CheckStateSchema,
  CopyOverrideSchema,
  EnrichmentSchema,
  LeadSchema,
  LeadStatusSchema,
  SettingsSchema,
  SiteConfigSchema,
  SiteSignalsSchema,
  type CheckState,
  type CopyOverride,
  type Enrichment,
  type Lead,
  type LeadStatus,
  type Settings,
  type SiteConfig,
  type SiteSignals,
} from "./schema";
import { MIN_LEAD_SCORE } from "./score";

/**
 * Postgres access. On Vercel it uses Neon (DATABASE_URL); on your machine it uses
 * PGlite, a Postgres that runs in-process and stores its files in data/pglite.
 */
export interface Sql {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
}

const MIGRATIONS: string[][] = [
  [
    `CREATE TABLE IF NOT EXISTS searches (
       id         TEXT PRIMARY KEY,
       niche      TEXT NOT NULL,
       location   TEXT NOT NULL,
       found      INT NOT NULL DEFAULT 0,
       status     TEXT NOT NULL DEFAULT 'running',
       error      TEXT,
       created_at TIMESTAMPTZ NOT NULL DEFAULT now()
     )`,
    `CREATE TABLE IF NOT EXISTS leads (
       id            TEXT PRIMARY KEY,
       slug          TEXT NOT NULL UNIQUE,
       source        TEXT NOT NULL,
       niche         TEXT NOT NULL,
       name          TEXT NOT NULL,
       city          TEXT NOT NULL,
       region        TEXT NOT NULL,
       search_id     TEXT REFERENCES searches(id) ON DELETE SET NULL,
       data          JSONB NOT NULL,
       enrichment    JSONB,
       signals       JSONB,
       site          JSONB,
       copy          JSONB,
       score         INT,
       score_reasons JSONB NOT NULL DEFAULT '[]',
       check_state   TEXT NOT NULL DEFAULT 'pending',
       check_error   TEXT,
       status        TEXT NOT NULL DEFAULT 'new',
       created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
       updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
     )`,
    `CREATE INDEX IF NOT EXISTS leads_search ON leads(search_id)`,
    `CREATE INDEX IF NOT EXISTS leads_status ON leads(status)`,
    `CREATE TABLE IF NOT EXISTS events (
       id      BIGSERIAL PRIMARY KEY,
       lead_id TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
       type    TEXT NOT NULL,
       note    TEXT,
       at      TIMESTAMPTZ NOT NULL DEFAULT now()
     )`,
    `CREATE TABLE IF NOT EXISTS suppression (
       value  TEXT PRIMARY KEY,
       reason TEXT,
       at     TIMESTAMPTZ NOT NULL DEFAULT now()
     )`,
    `CREATE TABLE IF NOT EXISTS settings (
       key   TEXT PRIMARY KEY,
       value TEXT NOT NULL
     )`,
  ],
  // 2: remove the fictional sample restaurants (the sample-data feature was dropped)
  [`DELETE FROM leads WHERE id LIKE 'mock-%'`],
];

declare global {
  var __pixelAwningSql: Promise<Sql> | undefined;
}

/** The shared connection, created and migrated on first use. */
export function getDb(): Promise<Sql> {
  globalThis.__pixelAwningSql ??= connect().catch((err) => {
    globalThis.__pixelAwningSql = undefined;
    throw err;
  });
  return globalThis.__pixelAwningSql;
}

async function connect(): Promise<Sql> {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  let sql: Sql;
  if (url) {
    const { neon } = await import("@neondatabase/serverless");
    const q = neon(url);
    sql = { query: async (text, params = []) => (await q.query(text, params)) as never };
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    // PGLITE_DIR=memory:// keeps everything in memory (used by tests).
    const dir = process.env.PGLITE_DIR ?? resolve(process.cwd(), "../../data/pglite");
    if (!dir.startsWith("memory://")) mkdirSync(dirname(dir), { recursive: true });
    const pg = new PGlite(dir);
    sql = { query: async (text, params = []) => (await pg.query(text, params)).rows as never };
  }
  await migrate(sql);
  return sql;
}

/** Create or update the tables. Runs once per connection. */
export async function migrate(sql: Sql): Promise<void> {
  await sql.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations (version INT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())",
  );
  const rows = await sql.query<{ v: number | null }>("SELECT max(version) AS v FROM schema_migrations");
  for (let v = rows[0]?.v ?? 0; v < MIGRATIONS.length; v++) {
    for (const statement of MIGRATIONS[v]!) await sql.query(statement);
    await sql.query("INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT DO NOTHING", [v + 1]);
  }
}

const json = (v: unknown) => (v === undefined ? null : JSON.stringify(v));

// ─── Leads ────────────────────────────────────────────────────────────────

export interface ScoreReason {
  points: number;
  reason: string;
  /** Not a problem with the site (e.g. "well reviewed"); left out of emails. */
  bonus?: boolean;
}

export interface LeadRecord {
  lead: Lead;
  slug: string;
  searchId?: string;
  enrichment?: Enrichment;
  signals?: SiteSignals;
  site?: SiteConfig;
  copy?: CopyOverride;
  score?: number;
  scoreReasons: ScoreReason[];
  checkState: CheckState;
  checkError?: string;
  status: LeadStatus;
  createdAt: string;
  updatedAt: string;
}

const LEAD_COLUMNS = `id, slug, search_id, data, enrichment, signals, site, copy, score, score_reasons,
  check_state, check_error, status, created_at::text AS created_at, updated_at::text AS updated_at`;

interface LeadRow {
  id: string;
  slug: string;
  search_id: string | null;
  data: unknown;
  enrichment: unknown;
  signals: unknown;
  site: unknown;
  copy: unknown;
  score: number | null;
  score_reasons: unknown;
  check_state: string;
  check_error: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

/** Parse a stored JSON value; a record that no longer fits the schema is dropped, not fatal. */
function parseOr<T>(schema: { safeParse(v: unknown): { success: boolean; data?: T } }, v: unknown): T | undefined {
  if (v === null || v === undefined) return undefined;
  const r = schema.safeParse(v);
  return r.success ? r.data : undefined;
}

function toRecord(row: LeadRow): LeadRecord {
  return {
    lead: LeadSchema.parse(row.data),
    slug: row.slug,
    searchId: row.search_id ?? undefined,
    enrichment: parseOr(EnrichmentSchema, row.enrichment),
    signals: parseOr(SiteSignalsSchema, row.signals),
    site: parseOr(SiteConfigSchema, row.site),
    copy: parseOr(CopyOverrideSchema, row.copy),
    score: row.score ?? undefined,
    scoreReasons: (row.score_reasons as ScoreReason[]) ?? [],
    checkState: CheckStateSchema.catch("pending").parse(row.check_state),
    checkError: row.check_error ?? undefined,
    status: LeadStatusSchema.catch("new").parse(row.status),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Insert leads that aren't stored yet. Returns how many were new. */
export async function insertLeads(sql: Sql, items: Array<{ lead: Lead; slug: string }>, searchId?: string): Promise<number> {
  let added = 0;
  for (const { lead, slug } of items) {
    const rows = await sql.query(
      `INSERT INTO leads (id, slug, source, niche, name, city, region, search_id, data)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
       ON CONFLICT (id) DO NOTHING RETURNING id`,
      [lead.id, slug, lead.source, lead.niche, lead.name, lead.address.city, lead.address.region, searchId ?? null, json(lead)],
    );
    if (rows.length) {
      added++;
      await addEvent(sql, lead.id, "found", lead.source);
    }
  }
  return added;
}

/** Host of a URL without "www.", lower-case. */
export function websiteHost(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(/^https?:\/\//i.test(url) ? url : `http://${url}`).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return undefined;
  }
}

/** SQL for a stored lead's website host, matching websiteHost(). */
const HOST_SQL = String.raw`lower(regexp_replace(data->>'website', '^[a-z]+://(www\.)?([^/:?#]+).*$', '\2', 'i'))`;

/**
 * Of these candidates, the ones already stored as leads (any status), matched by lead id
 * or by website host, so a business is never found twice even if its source id changes.
 */
export async function knownLeads(sql: Sql, candidates: Array<{ id: string; website?: string }>): Promise<Set<string>> {
  if (!candidates.length) return new Set();
  const hosts = candidates.map((c) => websiteHost(c.website)).filter((h): h is string => Boolean(h));
  const rows = await sql.query<{ id: string; host: string | null }>(
    `SELECT id, ${HOST_SQL} AS host FROM leads WHERE id = ANY($1::text[]) OR ${HOST_SQL} = ANY($2::text[])`,
    [candidates.map((c) => c.id), hosts],
  );
  const ids = new Set(rows.map((r) => r.id));
  const knownHosts = new Set(rows.map((r) => r.host).filter((h): h is string => Boolean(h)));
  return new Set(
    candidates
      .filter((c) => {
        const host = websiteHost(c.website);
        return ids.has(c.id) || (host !== undefined && knownHosts.has(host));
      })
      .map((c) => c.id),
  );
}

/** How many leads are stored for a state, to size how far a repeat search must look. */
export async function leadCountInRegion(sql: Sql, region: string): Promise<number> {
  const rows = await sql.query<{ n: string | number }>("SELECT count(*) AS n FROM leads WHERE region = $1", [region]);
  return Number(rows[0]?.n ?? 0);
}

export async function getLead(sql: Sql, idOrSlug: string): Promise<LeadRecord | undefined> {
  const rows = await sql.query<LeadRow>(`SELECT ${LEAD_COLUMNS} FROM leads WHERE id = $1 OR slug = $1`, [idOrSlug]);
  return rows[0] ? toRecord(rows[0]) : undefined;
}

/**
 * Where a lead belongs in the dashboard. Leads you've acted on go by their status. A
 * "new" lead is listed only once it scores MIN_LEAD_SCORE or more; until then it's
 * "low" (checked, the site doesn't need much work) or "unchecked" (pending or failed).
 */
export type LeadView = LeadStatus | "low" | "unchecked";

/** SQL for a lead's view; keep in step with LeadView. */
const VIEW_SQL = `CASE WHEN status <> 'new' THEN status
  WHEN score >= ${Number(MIN_LEAD_SCORE)} THEN 'new'
  WHEN check_state = 'done' THEN 'low'
  ELSE 'unchecked' END`;

/** Leads to work on: listed new leads, plus the ones in conversation. */
export const ACTIVE_VIEWS: LeadView[] = ["new", "contacted", "replied"];

/** True when a lead scores high enough to be listed as a target. */
export const isListed = (score: number | undefined | null) => typeof score === "number" && score >= MIN_LEAD_SCORE;

export interface LeadFilter {
  searchId?: string;
  views?: LeadView[];
  statuses?: LeadStatus[];
  checkState?: CheckState;
  minScore?: number;
  limit?: number;
}

/** SQL that's true when a lead has an email address to write to. */
const HAS_EMAIL_SQL = `(data->>'email' IS NOT NULL OR jsonb_array_length(coalesce(enrichment->'emails', '[]'::jsonb)) > 0)`;

export async function listLeads(sql: Sql, f: LeadFilter = {}): Promise<LeadRecord[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  const p = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };
  if (f.searchId) where.push(`search_id = ${p(f.searchId)}`);
  if (f.views?.length) where.push(`${VIEW_SQL} = ANY(${p(f.views)}::text[])`);
  if (f.statuses?.length) where.push(`status = ANY(${p(f.statuses)}::text[])`);
  if (f.checkState) where.push(`check_state = ${p(f.checkState)}`);
  if (f.minScore !== undefined) where.push(`score >= ${p(f.minScore)}`);
  // Same score: the ones you can actually email come first.
  const rows = await sql.query<LeadRow>(
    `SELECT ${LEAD_COLUMNS} FROM leads ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY score DESC NULLS LAST, ${HAS_EMAIL_SQL} DESC, name LIMIT ${Math.min(f.limit ?? 500, 2000)}`,
    params,
  );
  return rows.map(toRecord);
}

/** Every lead whose website was checked and that wasn't skipped as closed: the ones to re-score. */
export async function scorableLeads(sql: Sql): Promise<LeadRecord[]> {
  const rows = await sql.query<LeadRow>(
    `SELECT ${LEAD_COLUMNS} FROM leads WHERE signals IS NOT NULL AND signals->>'closed' IS NULL`,
  );
  return rows.map(toRecord);
}

/** Save new scores in one statement. */
export async function saveScores(sql: Sql, items: Array<{ id: string; score: number; reasons: ScoreReason[] }>): Promise<void> {
  if (!items.length) return;
  await sql.query(
    `UPDATE leads AS l SET score = v.score, score_reasons = v.reasons::jsonb, updated_at = now()
     FROM unnest($1::text[], $2::int[], $3::text[]) AS v(id, score, reasons) WHERE l.id = v.id`,
    [items.map((i) => i.id), items.map((i) => i.score), items.map((i) => JSON.stringify(i.reasons))],
  );
}

export async function pendingLeadIds(sql: Sql, searchId?: string): Promise<string[]> {
  const rows = await sql.query<{ id: string }>(
    `SELECT id FROM leads WHERE check_state = 'pending' ${searchId ? "AND search_id = $1" : ""} ORDER BY created_at`,
    searchId ? [searchId] : [],
  );
  return rows.map((r) => r.id);
}

export interface CheckResult {
  signals?: SiteSignals;
  enrichment?: Enrichment;
  score?: number;
  scoreReasons: ScoreReason[];
  site?: SiteConfig;
  checkState: CheckState;
  checkError?: string;
}

export async function saveCheck(sql: Sql, id: string, r: CheckResult): Promise<void> {
  await sql.query(
    `UPDATE leads SET signals = $2::jsonb, enrichment = $3::jsonb, score = $4, score_reasons = $5::jsonb,
       site = $6::jsonb, check_state = $7, check_error = $8, updated_at = now() WHERE id = $1`,
    [id, json(r.signals), json(r.enrichment), r.score ?? null, json(r.scoreReasons), json(r.site), r.checkState, r.checkError ?? null],
  );
}

export async function saveSite(sql: Sql, id: string, site: SiteConfig, copy?: CopyOverride): Promise<void> {
  await sql.query("UPDATE leads SET site = $2::jsonb, copy = $3::jsonb, updated_at = now() WHERE id = $1", [
    id,
    json(site),
    json(copy && Object.keys(copy).length ? copy : undefined),
  ]);
}

export async function setStatus(sql: Sql, id: string, status: LeadStatus, note?: string): Promise<void> {
  await sql.query("UPDATE leads SET status = $2, updated_at = now() WHERE id = $1", [id, status]);
  await addEvent(sql, id, `status:${status}`, note);
}

export async function addEvent(sql: Sql, leadId: string, type: string, note?: string): Promise<void> {
  await sql.query("INSERT INTO events (lead_id, type, note) VALUES ($1, $2, $3)", [leadId, type, note ?? null]);
}

/** How many leads are in each view (see LeadView), optionally for one search. */
export async function leadCounts(sql: Sql, searchId?: string): Promise<Partial<Record<LeadView, number>>> {
  const rows = await sql.query<{ view: LeadView; n: number }>(
    `SELECT ${VIEW_SQL} AS view, count(*)::int AS n FROM leads ${searchId ? "WHERE search_id = $1" : ""} GROUP BY 1`,
    searchId ? [searchId] : [],
  );
  return Object.fromEntries(rows.map((r) => [r.view, r.n]));
}

// ─── Suppression ──────────────────────────────────────────────────────────

/** Never contact this email address or domain again. */
export async function suppress(sql: Sql, value: string, reason?: string): Promise<void> {
  await sql.query(
    "INSERT INTO suppression (value, reason) VALUES ($1, $2) ON CONFLICT (value) DO UPDATE SET reason = EXCLUDED.reason",
    [value.trim().toLowerCase(), reason ?? null],
  );
}

function suppressionKeys(email?: string, website?: string): string[] {
  const keys: string[] = [];
  if (email) {
    const e = email.trim().toLowerCase();
    keys.push(e);
  }
  if (website) {
    try {
      keys.push(new URL(website).hostname.replace(/^www\./, "").toLowerCase());
    } catch {
      /* not a URL */
    }
  }
  return keys;
}

export async function isSuppressed(sql: Sql, email?: string, website?: string): Promise<boolean> {
  const keys = suppressionKeys(email, website);
  if (!keys.length) return false;
  const rows = await sql.query("SELECT 1 FROM suppression WHERE value = ANY($1::text[]) LIMIT 1", [keys]);
  return rows.length > 0;
}

// ─── Searches ─────────────────────────────────────────────────────────────

export interface SearchRecord {
  id: string;
  niche: string;
  location: string;
  found: number;
  status: string;
  error?: string;
  createdAt: string;
  pending: number;
}

export async function createSearch(sql: Sql, id: string, niche: string, location: string): Promise<void> {
  await sql.query("INSERT INTO searches (id, niche, location) VALUES ($1, $2, $3)", [id, niche, location]);
}

export async function finishSearch(sql: Sql, id: string, found: number, error?: string): Promise<void> {
  await sql.query("UPDATE searches SET found = $2, status = $3, error = $4 WHERE id = $1", [
    id,
    found,
    error ? "failed" : "done",
    error ?? null,
  ]);
}

export async function listSearches(sql: Sql, limit = 20): Promise<SearchRecord[]> {
  const rows = await sql.query<{
    id: string;
    niche: string;
    location: string;
    found: number;
    status: string;
    error: string | null;
    created_at: string;
    pending: number;
  }>(
    `SELECT s.id, s.niche, s.location, s.found, s.status, s.error, s.created_at::text AS created_at,
       (SELECT count(*)::int FROM leads l WHERE l.search_id = s.id AND l.check_state = 'pending') AS pending
     FROM searches s ORDER BY s.created_at DESC LIMIT $1`,
    [limit],
  );
  return rows.map((r) => ({
    id: r.id,
    niche: r.niche,
    location: r.location,
    found: r.found,
    status: r.status,
    error: r.error ?? undefined,
    createdAt: r.created_at,
    pending: r.pending,
  }));
}

// ─── Settings ─────────────────────────────────────────────────────────────

export async function getSettings(sql: Sql): Promise<Settings> {
  const rows = await sql.query<{ key: string; value: string }>("SELECT key, value FROM settings");
  return SettingsSchema.parse(Object.fromEntries(rows.map((r) => [r.key, r.value])));
}

/**
 * Internal bookkeeping (such as which scoring rules saved scores follow), kept in the
 * settings table under keys starting with "_". getSettings() ignores them.
 */
export async function getMarker(sql: Sql, key: string): Promise<string | undefined> {
  const rows = await sql.query<{ value: string }>("SELECT value FROM settings WHERE key = $1", [`_${key}`]);
  return rows[0]?.value;
}

export async function setMarker(sql: Sql, key: string, value: string): Promise<void> {
  await sql.query("INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value", [
    `_${key}`,
    value,
  ]);
}

export async function saveSettings(sql: Sql, settings: Settings): Promise<void> {
  for (const [key, value] of Object.entries(SettingsSchema.parse(settings))) {
    await sql.query(
      "INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
      [key, value],
    );
  }
}
