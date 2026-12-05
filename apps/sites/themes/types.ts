import type { SiteConfig, ThemeId } from "@pixel-awning/shared/schema";
import type { ComponentType } from "react";

/** Class names a theme gives the shared sections, plus its own hero and menu. */
export interface Theme {
  id: ThemeId;
  /** next/font variable classes the theme needs. */
  fonts: string;
  displayFont: string;
  bodyFont: string;
  /** Base text styles for the whole page. */
  page: string;
  container: string;
  section: string;
  sectionAlt: string;
  eyebrow: string;
  h2: string;
  lead: string;
  btn: string;
  btnAlt: string;
  /** A primary-coloured button placed on a primary background. */
  btnInverse: string;
  card: string;
  input: string;
  rule: string;
  Hero: ComponentType<{ site: SiteConfig; theme: Theme }>;
  Menu: ComponentType<{ site: SiteConfig; theme: Theme }>;
}
