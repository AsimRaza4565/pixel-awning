import type { DuckDBConnection } from "@duckdb/node-api";
import type { Lead } from "@pixel-awning/shared/schema";
import type { Area } from "./geocode";

/**
 * Overture Maps places, queried straight from its public files on S3 with DuckDB.
 * Only the rows inside the search area are downloaded.
 */

declare global {
  var __pixelAwningDuck: Promise<DuckDBConnection> | undefined;
  var __pixelAwningOvertureRelease: { release: string; at: number } | undefined;
}

export async function duck(): Promise<DuckDBConnection> {
  globalThis.__pixelAwningDuck ??= (async () => {
    const { DuckDBInstance } = await import("@duckdb/node-api");
    const instance = await DuckDBInstance.create(":memory:");
    const c = await instance.connect();
    // Serverless hosts only allow writing to /tmp.
    if (process.env.VERCEL) await c.run("SET home_directory = '/tmp'; SET extension_directory = '/tmp/duckdb_extensions';");
    await c.run("INSTALL httpfs; LOAD httpfs; SET s3_region = 'us-west-2'; SET memory_limit = '1GB';");
    return c;
  })().catch((err) => {
    globalThis.__pixelAwningDuck = undefined;
    throw err;
  });
  return globalThis.__pixelAwningDuck;
}

/** The newest Overture release, from its public catalog (cached for a day). */
export async function latestRelease(): Promise<string> {
  const cached = globalThis.__pixelAwningOvertureRelease;
  if (cached && Date.now() - cached.at < 86_400_000) return cached.release;
  const res = await fetch("https://stac.overturemaps.org/catalog.json", { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`Overture catalog returned ${res.status}`);
  const { latest } = (await res.json()) as { latest?: string };
  if (!latest || !/^\d{4}-\d{2}-\d{2}\.\d+$/.test(latest)) throw new Error("Overture catalog has no latest release");
  globalThis.__pixelAwningOvertureRelease = { release: latest, at: Date.now() };
  return latest;
}

export interface PlaceRow {
  id: string;
  name: string | null;
  basic_category: string | null;
  primary_category: string | null;
  websites: string[] | null;
  emails: string[] | null;
  phones: string[] | null;
  socials: string[] | null;
  street: string | null;
  locality: string | null;
  postcode: string | null;
  region: string | null;
  lng: number;
  lat: number;
}

const human = (category: string) => {
  const s = category.replace(/_/g, " ");
  return s.length > 60 ? s.slice(0, 60) : s;
};

/** "+15123867863" → "(512) 386-7863" */
export function formatUsPhone(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const d = raw.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : raw.slice(0, 30);
}

const validUrl = (u: string | undefined) => {
  if (!u) return undefined;
  try {
    const url = new URL(/^https?:\/\//i.test(u) ? u : `http://${u}`);
    return url.hostname.includes(".") ? url.toString() : undefined;
  } catch {
    return undefined;
  }
};

const validEmail = (e: string | undefined) => (e && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e) ? e.toLowerCase() : undefined);

export function placeToLead(row: PlaceRow, niche: string, area: Area): Lead | undefined {
  const website = validUrl(row.websites?.[0]);
  if (!row.name || !row.street || !website) return undefined;
  const region = (row.region ?? area.region ?? "").replace(/^US-/, "").slice(0, 40);
  if (!region) return undefined;
  return {
    id: `ovt-${row.id}`,
    source: "overture",
    name: row.name.slice(0, 120),
    niche,
    category: human(row.primary_category ?? row.basic_category ?? niche),
    address: {
      street: row.street.slice(0, 120),
      city: (row.locality ?? area.city).slice(0, 80),
      region,
      postcode: row.postcode?.slice(0, 5),
      country: "US",
    },
    geo: { lat: row.lat, lng: row.lng },
    phone: formatUsPhone(row.phones?.[0]),
    email: validEmail(row.emails?.[0]),
    website,
    socials: (row.socials ?? []).map(validUrl).filter((u): u is string => Boolean(u)).slice(0, 6),
    hours: [],
  };
}

const NOT_A_WEBSITE = /(?:^|\.)(?:(?:facebook|instagram|yelp|tiktok|twitter|x|doordash|ubereats|grubhub|google|tripadvisor)\.com|linktr\.ee|business\.site)$/i;

const hostOf = (u: string | undefined) => {
  try {
    return new URL(/^https?:\/\//i.test(u ?? "") ? u! : `http://${u}`).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return undefined;
  }
};

/**
 * Keep independent businesses: no chain brand (filtered in SQL), no website shared by
 * several locations, and a real website rather than a social or delivery page.
 */
export function independentOnly(rows: PlaceRow[]): PlaceRow[] {
  const perHost = new Map<string, number>();
  for (const r of rows) {
    const h = hostOf(r.websites?.[0]);
    if (h) perHost.set(h, (perHost.get(h) ?? 0) + 1);
  }
  return rows.filter((r) => {
    const h = hostOf(r.websites?.[0]);
    return h !== undefined && perHost.get(h) === 1 && !NOT_A_WEBSITE.test(h);
  });
}

export async function findPlaces(area: Area, categories: readonly string[], limit: number): Promise<PlaceRow[]> {
  const [release, c] = await Promise.all([latestRelease(), duck()]);
  const [west, south, east, north] = area.bbox;
  const categoryList = categories.map((cat) => `'${cat.replace(/[^a-z_]/g, "")}'`).join(", ");
  const sql = `
    SELECT id, names.primary AS name, basic_category, taxonomy.primary AS primary_category,
      websites, emails, phones, socials,
      addresses[1].freeform AS street, addresses[1].locality AS locality,
      addresses[1].postcode AS postcode, addresses[1].region AS region,
      (bbox.xmin + bbox.xmax) / 2 AS lng, (bbox.ymin + bbox.ymax) / 2 AS lat
    FROM read_parquet('s3://overturemaps-us-west-2/release/${release}/theme=places/type=place/*', hive_partitioning = 1)
    WHERE bbox.xmin BETWEEN ${west} AND ${east}
      AND bbox.ymin BETWEEN ${south} AND ${north}
      AND basic_category IN (${categoryList})
      AND websites IS NOT NULL
      AND brand IS NULL
      AND coalesce(operating_status, 'open') = 'open'
      AND confidence >= 0.5
    ORDER BY (emails IS NOT NULL) DESC, confidence DESC
    LIMIT ${Math.max(1, Math.min(limit, 1000))}`;
  const reader = await c.runAndReadAll(sql);
  return independentOnly(reader.getRowObjectsJson() as unknown as PlaceRow[]);
}
