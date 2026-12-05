import { USER_AGENT } from "../http";

export interface Area {
  name: string;
  city: string;
  region?: string;
  /** [west, south, east, north] */
  bbox: [number, number, number, number];
}

const US_STATES: Record<string, string> = {
  alabama: "AL", alaska: "AK", arizona: "AZ", arkansas: "AR", california: "CA", colorado: "CO", connecticut: "CT",
  delaware: "DE", "district of columbia": "DC", florida: "FL", georgia: "GA", hawaii: "HI", idaho: "ID", illinois: "IL",
  indiana: "IN", iowa: "IA", kansas: "KS", kentucky: "KY", louisiana: "LA", maine: "ME", maryland: "MD",
  massachusetts: "MA", michigan: "MI", minnesota: "MN", mississippi: "MS", missouri: "MO", montana: "MT", nebraska: "NE",
  nevada: "NV", "new hampshire": "NH", "new jersey": "NJ", "new mexico": "NM", "new york": "NY", "north carolina": "NC",
  "north dakota": "ND", ohio: "OH", oklahoma: "OK", oregon: "OR", pennsylvania: "PA", "rhode island": "RI",
  "south carolina": "SC", "south dakota": "SD", tennessee: "TN", texas: "TX", utah: "UT", vermont: "VT", virginia: "VA",
  washington: "WA", "west virginia": "WV", wisconsin: "WI", wyoming: "WY",
};

/** Largest area searched at once, in degrees (about 70 miles), so one query stays fast. */
const MAX_SPAN = 1.0;

/** Find a US city's bounding box with OpenStreetMap's Nominatim (free, one request per search). */
export async function geocodeCity(query: string): Promise<Area> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({ q: query, countrycodes: "us", format: "jsonv2", limit: "1", addressdetails: "1" }).toString();
  const res = await fetch(url, { headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`Couldn't look up "${query}" (map service returned ${res.status}). Try again in a minute.`);
  const results = (await res.json()) as Array<{
    display_name: string;
    boundingbox: [string, string, string, string];
    address?: { city?: string; town?: string; village?: string; hamlet?: string; state?: string };
  }>;
  const hit = results[0];
  if (!hit) throw new Error(`Couldn't find "${query}". Try "City, ST", e.g. "Austin, TX".`);

  const [south, north, west, east] = hit.boundingbox.map(Number) as [number, number, number, number];
  const cx = (west + east) / 2;
  const cy = (south + north) / 2;
  const halfX = Math.min((east - west) / 2, MAX_SPAN / 2);
  const halfY = Math.min((north - south) / 2, MAX_SPAN / 2);

  const a = hit.address ?? {};
  return {
    name: hit.display_name,
    city: a.city ?? a.town ?? a.village ?? a.hamlet ?? query.split(",")[0]!.trim(),
    region: a.state ? US_STATES[a.state.toLowerCase()] : undefined,
    bbox: [cx - halfX, cy - halfY, cx + halfX, cy + halfY],
  };
}
