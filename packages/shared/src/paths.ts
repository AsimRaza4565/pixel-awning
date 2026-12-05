import { fileURLToPath } from "node:url";
import { join } from "node:path";

/** Repository root (this file lives in packages/shared/src). */
export const ROOT = fileURLToPath(new URL("../../../", import.meta.url));

export const DATA_DIR = join(ROOT, "data");
export const DB_PATH = join(DATA_DIR, "leads.db");
export const SITES_DIR = join(DATA_DIR, "sites");
export const COPY_DIR = join(DATA_DIR, "copy");
export const CACHE_DIR = join(DATA_DIR, "cache");
export const OUTREACH_DIR = join(ROOT, "outreach");
export const EXPORTS_DIR = join(ROOT, "exports");
