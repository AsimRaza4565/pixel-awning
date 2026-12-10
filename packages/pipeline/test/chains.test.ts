import { afterEach, describe, expect, it, vi } from "vitest";
import { findPlaces, independentOnly, isBranchPage, placesSql, type PlaceRow } from "../src/find/overture";

describe("isBranchPage", () => {
  // Real "websites" of chain branches found in a search in Austin, TX.
  it.each([
    "https://www.starbucks.com/store-locator/store/7788/",
    "https://locations.papajohns.com/united-states/tx/78701/austin/411-w-martin-luther-king-jr-blvd?utm_source=facebook-store-pages",
    "https://www.freddys.com/location/pflugerville-tx?utm_source=fb&utm_medium=organic",
    "https://locations.schlotzskys.com/tx/sunset-valley/5601-brodie-ln?utm_source=extnet&utm_medium=organic",
    "https://mrgattispizza.com/homepage/locations/gattis-pizza-william-cannon/?utm_source=extendednetwork&y_source=1_MTc0",
    "https://stores.example-chain.com/tx/austin",
    "https://example-chain.com/?y_source=1_ABC",
  ])("spots a chain branch page: %s", (url) => {
    expect(isBranchPage(url)).toBe(true);
  });

  it.each([
    "https://www.joesbbqaustin.com/",
    "http://joesbbqaustin.com/menu",
    "https://www.joesbbqaustin.com/?utm_source=gmb",
    "https://www.localbakery.com/about",
    "https://www.joesbbqaustin.com/locations",
    "joesbbqaustin.com",
  ])("leaves an independent site alone: %s", (url) => {
    expect(isBranchPage(url)).toBe(false);
  });
});

const row = (id: string, website: string): PlaceRow => ({
  id,
  name: id,
  basic_category: "restaurant",
  primary_category: "restaurant",
  websites: [website],
  emails: null,
  phones: null,
  socials: null,
  street: "1 Main St",
  locality: "Austin",
  postcode: "78701",
  region: "TX",
  lng: -97.7,
  lat: 30.3,
});

describe("independentOnly", () => {
  it("keeps independents and drops shared sites, social pages and branch pages", () => {
    const kept = independentOnly([
      row("joes", "https://joesbbqaustin.com/"),
      row("chain-a", "https://www.bigchain.com/"),
      row("chain-b", "https://bigchain.com/"),
      row("fb", "https://www.facebook.com/joestacos"),
      row("branch", "https://locations.schlotzskys.com/tx/austin/1-main-st"),
    ]);
    expect(kept.map((r) => r.id)).toEqual(["joes"]);
  });
});

const area = { name: "Austin", city: "Austin", region: "TX", bbox: [-98, 30, -97.5, 30.5] as [number, number, number, number] };

describe("placesSql", () => {
  it("counts shared websites and names across the whole area before the limit", () => {
    const sql = placesSql("2026-11-19.0", area, ["restaurant", "cafe"], 40);
    expect(sql).toContain("s3://overturemaps-us-west-2/release/2026-11-19.0/theme=places/type=place/*");
    // The counts are taken over the area, and the category filter comes after them.
    expect(sql.indexOf("OVER (PARTITION BY host)")).toBeLessThan(sql.indexOf("basic_category IN ('restaurant', 'cafe')"));
    expect(sql).toMatch(/host_places = 1\s+AND name_places <= 2/);
    expect(sql).toMatch(/LIMIT 40$/);
  });

  it("has a plain form without the counts", () => {
    const sql = placesSql("2026-11-19.0", area, ["restaurant"], 40, false);
    expect(sql).not.toContain("OVER");
    expect(sql).toContain("basic_category IN ('restaurant')");
  });

  it("keeps anything but category names out of the SQL", () => {
    expect(placesSql("r", area, ["cafe'); DROP TABLE x; --"], 5)).toContain("basic_category IN ('cafex')");
  });
});

describe("findPlaces", () => {
  afterEach(() => {
    globalThis.__pixelAwningDuck = undefined;
    globalThis.__pixelAwningOvertureRelease = undefined;
    vi.restoreAllMocks();
  });

  it("falls back to the plain search if the chain-count query fails", async () => {
    const queries: string[] = [];
    globalThis.__pixelAwningOvertureRelease = { release: "2026-11-19.0", at: Date.now() };
    globalThis.__pixelAwningDuck = Promise.resolve({
      runAndReadAll: async (sql: string) => {
        queries.push(sql);
        if (sql.includes("OVER")) throw new Error("Out of Memory Error");
        return { getRowObjectsJson: () => [row("joes", "https://joesbbqaustin.com/"), row("branch", "https://www.starbucks.com/store-locator/store/7788")] };
      },
    } as never);
    vi.spyOn(console, "error").mockImplementation(() => {});

    const rows = await findPlaces(area, ["restaurant"], 10);
    expect(queries).toHaveLength(2);
    expect(queries[1]).not.toContain("OVER");
    expect(rows.map((r) => r.id)).toEqual(["joes"]);
    expect(console.error).toHaveBeenCalledOnce();
  });
});
