import { describe, expect, it } from "vitest";
import { contrast, normaliseHex } from "../src/color";
import { THEME_IDS } from "../src/schema";
import { previewSlug, slugify } from "../src/slug";
import { paletteFor, THEME_PALETTES, themeFor } from "../src/themes";

describe("theme palettes", () => {
  for (const id of THEME_IDS) {
    const p = THEME_PALETTES[id];
    it(`${id} meets WCAG AA for text`, () => {
      expect(contrast(p.text, p.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.text, p.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.muted, p.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.muted, p.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.onPrimary, p.primary)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.primary, p.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.primary, p.surface)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it("uses a readable brand colour", () => {
    const p = paletteFor("warm-local", "#7c2d80");
    expect(p.primary).toBe("#7c2d80");
    expect(contrast(p.onPrimary, p.primary)).toBeGreaterThanOrEqual(4.5);
  });

  it("ignores a brand colour that would be hard to read", () => {
    expect(paletteFor("bold-diner", "#c8102e")).toEqual(THEME_PALETTES["bold-diner"]);
    expect(paletteFor("warm-local", "#ffe680")).toEqual(THEME_PALETTES["warm-local"]);
    expect(paletteFor("warm-local", "not a colour")).toEqual(THEME_PALETTES["warm-local"]);
  });
});

describe("themeFor", () => {
  it("maps restaurant categories to themes", () => {
    expect(themeFor("barbecue joint")).toBe("bold-diner");
    expect(themeFor("pizza place")).toBe("bold-diner");
    expect(themeFor("wine bar and bistro")).toBe("elegant-bistro");
    expect(themeFor("bakery")).toBe("warm-local");
    expect(themeFor("something new")).toBe("warm-local");
  });
});

describe("slugs and colours", () => {
  it("slugifies names", () => {
    expect(slugify("Tony's Corner Slice")).toBe("tonys-corner-slice");
    expect(slugify("Smoke & Timber BBQ")).toBe("smoke-and-timber-bbq");
    expect(slugify("Café Olé!")).toBe("cafe-ole");
  });

  it("makes stable, hard-to-guess preview slugs", () => {
    const a = previewSlug("Marigold Kitchen", "lead-1");
    expect(a).toMatch(/^marigold-kitchen-[0-9a-f]{6}$/);
    expect(previewSlug("Marigold Kitchen", "lead-1")).toBe(a);
    expect(previewSlug("Marigold Kitchen", "lead-2")).not.toBe(a);
  });

  it("normalises hex colours", () => {
    expect(normaliseHex("#ABC")).toBe("#aabbcc");
    expect(normaliseHex("c8102e")).toBe("#c8102e");
    expect(normaliseHex("red")).toBeUndefined();
  });
});
