"use client";

import { useState } from "react";

/** Says plainly that this is a concept, not the business's official site. */
export function ConceptBanner({ business, studio }: { business: string; studio: string }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <aside
      aria-label="About this page"
      className="relative z-50 flex items-center justify-center gap-3 bg-[#111111] px-10 py-2 text-center font-sans text-[13px] leading-snug text-white"
    >
      <p>
        Free redesign concept prepared for <strong className="font-semibold">{business}</strong> by {studio}. Not the
        official site.
      </p>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-lg text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
        aria-label="Dismiss this notice"
      >
        ×
      </button>
    </aside>
  );
}
