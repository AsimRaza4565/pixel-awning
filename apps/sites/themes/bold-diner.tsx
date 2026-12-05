import { nicheWords } from "@pixel-awning/shared/niches";
import { PhoneIcon, StarIcon } from "@/components/icons";
import { anton, archivo } from "@/lib/fonts";
import type { Theme } from "./types";

/** Diner checkerboard strip. */
function Checker() {
  return (
    <svg aria-hidden className="block h-8 w-full" preserveAspectRatio="none">
      <defs>
        <pattern id="checker" width="32" height="32" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" className="fill-primary" />
          <rect x="16" y="16" width="16" height="16" className="fill-primary" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#checker)" />
    </svg>
  );
}

export const boldDiner: Theme = {
  id: "bold-diner",
  fonts: `${anton.variable} ${archivo.variable}`,
  displayFont: "var(--font-anton)",
  bodyFont: "var(--font-archivo)",
  page: "font-body text-[17px] leading-relaxed",
  container: "mx-auto w-full max-w-6xl px-5 sm:px-8",
  section: "py-20 sm:py-28",
  sectionAlt: "bg-surface py-20 sm:py-28",
  eyebrow: "text-xs font-bold uppercase tracking-[0.3em] text-primary",
  h2: "font-display text-5xl uppercase leading-none tracking-wide sm:text-6xl",
  lead: "text-lg text-muted",
  btn: "inline-flex items-center justify-center gap-2 bg-primary px-7 py-4 font-display text-lg uppercase tracking-wider text-on-primary shadow-[5px_5px_0_0_var(--c-accent)] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0_0_var(--c-accent)]",
  btnAlt:
    "inline-flex items-center justify-center gap-2 border-2 border-ink px-6 py-3 font-display uppercase tracking-wider transition hover:bg-ink hover:text-bg",
  btnInverse:
    "inline-flex shrink-0 items-center justify-center gap-2 bg-bg px-7 py-4 font-display text-lg uppercase tracking-wider text-ink transition hover:opacity-90",
  card: "border-2 border-ink/15 bg-bg p-7",
  input: "w-full border-2 border-ink/20 bg-bg px-4 py-3 text-ink placeholder:text-muted focus:border-primary",
  rule: "border-ink/15",

  Hero({ site, theme: t }) {
    const items = site.services.map((s) => s.name);
    return (
      <section aria-labelledby="hero-title" className="relative overflow-hidden">
        <div className={`${t.container} relative pb-16 pt-10 sm:pb-24 sm:pt-16`}>
          <p className={t.eyebrow}>{site.tagline}</p>
          <h1
            id="hero-title"
            className="mt-6 max-w-5xl font-display text-6xl uppercase leading-[0.92] tracking-tight sm:text-8xl lg:text-9xl"
          >
            {site.businessName}
          </h1>
          <p className="mt-6 max-w-2xl font-display text-2xl uppercase leading-tight tracking-wide text-primary sm:text-3xl">
            {site.heroHeadline}
          </p>
          <p className="mt-5 max-w-xl text-lg text-muted">{site.heroSubtext}</p>
          <div className="mt-10 flex flex-wrap items-center gap-5">
            <a href={site.primaryCta.href} className={t.btn}>
              <PhoneIcon /> {site.primaryCta.label}
            </a>
            {site.services.length > 0 && (
              <a href="#menu" className="font-semibold underline decoration-primary decoration-2 underline-offset-8">
                {nicheWords(site.niche).seeOffer}
              </a>
            )}
            {site.rating !== undefined && (
              <div className="ml-auto hidden size-32 shrink-0 rotate-12 flex-col items-center justify-center rounded-full bg-accent text-center text-bg sm:flex">
                <span className="flex items-center gap-1 font-display text-4xl">
                  {site.rating.toFixed(1)} <StarIcon className="size-6" />
                </span>
                {site.reviewCount && (
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {site.reviewCount.toLocaleString("en-US")} reviews
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
        <Checker />
        {items.length > 0 && (
          <div className="overflow-hidden whitespace-nowrap bg-primary py-4 text-on-primary" aria-hidden>
            <p className="font-display text-2xl uppercase tracking-wider">
              {[...items, ...items, ...items].map((name, i) => (
                <span key={i} className="mx-6 inline-block">
                  {name} <span className="ml-6 text-accent">✦</span>
                </span>
              ))}
            </p>
          </div>
        )}
      </section>
    );
  },

  Menu({ site, theme: t }) {
    if (site.services.length === 0) return null;
    return (
      <section id="menu" aria-labelledby="menu-title" className={t.section}>
        <div className={t.container}>
          <p className={t.eyebrow}>{nicheWords(site.niche).offer}</p>
          <h2 id="menu-title" className={`${t.h2} mt-3`}>
            {site.servicesTitle}
          </h2>
          <ol className="mt-12 grid gap-px overflow-hidden border-2 border-ink/15 bg-ink/15 sm:grid-cols-2 lg:grid-cols-3">
            {site.services.map((item, i) => (
              <li key={item.name} className="bg-bg p-7">
                <span aria-hidden className="font-display text-5xl text-primary">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 font-display text-2xl uppercase tracking-wide">{item.name}</h3>
                {item.description && <p className="mt-2 text-muted">{item.description}</p>}
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  },
};
