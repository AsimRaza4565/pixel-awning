import { contrast, normaliseHex, textOn } from "./color";
import type { Palette, ThemeId } from "./schema";

export const THEME_PALETTES: Record<ThemeId, Palette> = {
  // Cream, terracotta and herb green: cafés, bakeries, family restaurants.
  "warm-local": {
    primary: "#b5452b",
    onPrimary: "#ffffff",
    accent: "#2f5d50",
    bg: "#fbf6ee",
    surface: "#f3e8d8",
    text: "#2b2118",
    muted: "#6b5a4a",
  },
  // Charcoal and mustard: barbecue, pizza, burgers, tacos.
  "bold-diner": {
    primary: "#f2b533",
    onPrimary: "#141414",
    accent: "#e2532d",
    bg: "#141414",
    surface: "#1f1f1f",
    text: "#f7f3ea",
    muted: "#b9b2a5",
  },
  // Ivory, ink and bronze: bistros, wine bars, ramen, fine dining.
  "elegant-bistro": {
    primary: "#1c1a17",
    onPrimary: "#f6f2ea",
    accent: "#7f5f27",
    bg: "#f6f2ea",
    surface: "#ece5d8",
    text: "#1c1a17",
    muted: "#5e574d",
  },
};

const RULES: Array<[ThemeId, RegExp]> = [
  ["bold-diner", /bbq|barbecue|smokehouse|pizza|burger|taco|taqueria|mexican|tex mex|latin|empanada|wings|diner|hot dog|sandwich|deli|chicken|food truck|cajun|southern|soul food/i],
  ["elegant-bistro", /bistro|wine|ramen|sushi|japanese|steak|french|italian|mediterranean|tapas|fine dining|cocktail|izakaya|omakase|seafood|oyster/i],
  ["warm-local", /cafe|café|coffee|bakery|brunch|breakfast|tea|dessert|ice cream|donut|family|indian|thai|vegan/i],
];

/** Default theme for a business category. */
export function themeFor(category: string): ThemeId {
  for (const [theme, re] of RULES) if (re.test(category)) return theme;
  return "warm-local";
}

/**
 * The theme's palette, with the business's own brand colour as primary when it stays
 * readable (WCAG AA, 4.5:1) both under button text and as small text on the page and
 * on surface panels, since themes use primary for both.
 */
export function paletteFor(theme: ThemeId, brandColor?: string): Palette {
  const base = THEME_PALETTES[theme];
  const brand = normaliseHex(brandColor);
  if (!brand) return base;
  const onPrimary = textOn(brand);
  const readable = [onPrimary, base.bg, base.surface].every((c) => contrast(brand, c) >= 4.5);
  if (!readable) return base;
  return { ...base, primary: brand, onPrimary };
}
