import { createHash } from "node:crypto";

export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
}

/**
 * A stable, hard-to-guess preview slug: the business name plus a short hash of the
 * lead id, so one prospect can't find another's demo by editing the URL.
 */
export function previewSlug(name: string, leadId: string): string {
  const hash = createHash("sha256").update(`pixel-awning:${leadId}`).digest("hex").slice(0, 6);
  return `${slugify(name) || "business"}-${hash}`;
}
