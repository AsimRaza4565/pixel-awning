function channel(hex: string, i: number): number {
  return parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
}

/** WCAG relative luminance of a #rrggbb colour. */
export function luminance(hex: string): number {
  const [r, g, b] = [0, 1, 2].map((i) => {
    const c = channel(hex, i);
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two colours, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const LIGHT = "#FFFFFF";
const DARK = "#141414";

/** The text colour (near-white or near-black) that reads best on a background. */
export function textOn(bg: string): string {
  return contrast(LIGHT, bg) >= contrast(DARK, bg) ? LIGHT : DARK;
}

/** Normalise "#abc", "abc" or "#AABBCC" to "#aabbcc"; undefined if it isn't a hex colour. */
export function normaliseHex(input: string | undefined): string | undefined {
  if (!input) return undefined;
  let h = input.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(h)) h = [...h].map((c) => c + c).join("");
  return /^[0-9a-f]{6}$/.test(h) ? `#${h}` : undefined;
}
