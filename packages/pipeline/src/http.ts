/**
 * Polite HTTP for third-party sites: an honest user agent, timeouts, a size cap, and
 * a pause between requests to the same site.
 */
export const USER_AGENT = "Mozilla/5.0 (compatible; SiteReview/1.0; one-time website check)";

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface FetchedPage {
  status: number;
  url: string;
  headers: Headers;
  text: string;
}

const MAX_BYTES = 1_500_000;

export async function fetchText(url: string, timeoutMs = 12_000, accept = "text/html,application/xhtml+xml"): Promise<FetchedPage> {
  const res = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept, "accept-language": "en-US,en;q=0.8" },
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });
  const reader = res.body?.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (reader) {
    while (size < MAX_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.byteLength;
    }
    await reader.cancel().catch(() => {});
  }
  const text = new TextDecoder("utf-8", { fatal: false }).decode(Buffer.concat(chunks));
  return { status: res.status, url: res.url || url, headers: res.headers, text };
}

const TLS_CODES = new Set([
  "CERT_HAS_EXPIRED",
  "ERR_TLS_CERT_ALTNAME_INVALID",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
  "DEPTH_ZERO_SELF_SIGNED_CERT",
  "SELF_SIGNED_CERT_IN_CHAIN",
  "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
  "CERT_NOT_YET_VALID",
  "ERR_SSL_WRONG_VERSION_NUMBER",
]);

/** True when a fetch failed because of the site's TLS certificate. */
export function isTlsError(err: unknown): boolean {
  const cause = (err as { cause?: { code?: string } })?.cause;
  return Boolean(cause?.code && (TLS_CODES.has(cause.code) || cause.code.startsWith("ERR_TLS") || cause.code.includes("CERT")));
}

/** Disallowed path prefixes for all robots ("User-agent: *") in a robots.txt file. */
export function parseRobots(txt: string): string[] {
  const disallow: string[] = [];
  let applies = false;
  let inAgents = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i);
    if (!m) continue;
    const key = m[1]!.toLowerCase();
    const value = m[2]!.trim();
    if (key === "user-agent") {
      if (!inAgents) applies = false;
      inAgents = true;
      if (value === "*") applies = true;
    } else {
      inAgents = false;
      if (key === "disallow" && applies && value) disallow.push(value);
    }
  }
  return disallow;
}

export function robotsAllows(disallow: string[], path: string): boolean {
  return !disallow.some((prefix) => path.startsWith(prefix.replace(/\*.*$/, "")));
}
