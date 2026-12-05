export interface PageSpeedResult {
  performance?: number;
  viewport?: boolean;
}

/**
 * Google PageSpeed Insights, mobile. Free; an API key (PAGESPEED_API_KEY) raises the
 * daily limit. Returns nothing rather than failing the whole check.
 */
export async function pageSpeed(url: string, key = process.env.PAGESPEED_API_KEY): Promise<PageSpeedResult> {
  const api = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  api.searchParams.set("url", url);
  api.searchParams.set("strategy", "mobile");
  api.searchParams.set("category", "performance");
  if (key) api.searchParams.set("key", key);
  try {
    const res = await fetch(api, { signal: AbortSignal.timeout(90_000) });
    if (!res.ok) return {};
    const data = (await res.json()) as {
      lighthouseResult?: {
        categories?: { performance?: { score?: number | null } };
        audits?: { viewport?: { score?: number | null } };
      };
    };
    const score = data.lighthouseResult?.categories?.performance?.score;
    const viewport = data.lighthouseResult?.audits?.viewport?.score;
    return {
      performance: typeof score === "number" ? Math.round(score * 100) : undefined,
      viewport: typeof viewport === "number" ? viewport === 1 : undefined,
    };
  } catch {
    return {};
  }
}
