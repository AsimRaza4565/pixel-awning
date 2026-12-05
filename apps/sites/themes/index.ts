import type { ThemeId } from "@pixel-awning/shared/schema";
import { boldDiner } from "./bold-diner";
import { elegantBistro } from "./elegant-bistro";
import type { Theme } from "./types";
import { warmLocal } from "./warm-local";

export const THEMES: Record<ThemeId, Theme> = {
  "warm-local": warmLocal,
  "bold-diner": boldDiner,
  "elegant-bistro": elegantBistro,
};
