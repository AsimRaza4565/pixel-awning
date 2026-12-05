import { nicheWords } from "@pixel-awning/shared/niches";
import { ArrowIcon, PhoneIcon } from "@/components/icons";
import { cormorant, manrope } from "@/lib/fonts";
import type { Theme } from "./types";

function Ornament({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 12" className={`h-3 w-40 text-accent ${className}`} aria-hidden>
      <path d="M0 6h85M115 6h85" stroke="currentColor" strokeWidth="1" />
      <path d="M100 0l6 6-6 6-6-6Z" fill="currentColor" />
    </svg>
  );
}

/** Thin double arch framing the hero. */
function ArchFrame() {
  return (
    <svg
      viewBox="0 0 600 700"
      className="pointer-events-none absolute left-1/2 top-0 h-full w-auto -translate-x-1/2 text-accent"
      aria-hidden
      preserveAspectRatio="xMidYMin meet"
    >
      <path d="M40 700V300C40 156 156 40 300 40s260 116 260 260v400" fill="none" stroke="currentColor" strokeOpacity="0.35" />
      <path d="M60 700V300C60 167 167 60 300 60s240 107 240 240v400" fill="none" stroke="currentColor" strokeOpacity="0.2" />
    </svg>
  );
}

export const elegantBistro: Theme = {
  id: "elegant-bistro",
  fonts: `${cormorant.variable} ${manrope.variable}`,
  displayFont: "var(--font-cormorant)",
  bodyFont: "var(--font-manrope)",
  page: "font-body text-[16px] leading-relaxed",
  container: "mx-auto w-full max-w-6xl px-5 sm:px-8",
  section: "py-20 sm:py-28",
  sectionAlt: "bg-surface py-20 sm:py-28",
  eyebrow: "text-[11px] font-semibold uppercase tracking-[0.35em] text-accent",
  h2: "font-display text-5xl font-medium leading-tight sm:text-6xl",
  lead: "text-lg leading-8 text-muted",
  btn: "inline-flex items-center justify-center gap-2 bg-primary px-7 py-3.5 text-[13px] font-semibold uppercase tracking-[0.2em] text-on-primary transition hover:opacity-90",
  btnAlt:
    "inline-flex items-center justify-center gap-2 border border-ink/30 px-7 py-3.5 text-[13px] font-semibold uppercase tracking-[0.2em] transition hover:bg-ink/5",
  btnInverse:
    "inline-flex shrink-0 items-center justify-center gap-2 border border-on-primary/50 px-7 py-3.5 text-[13px] font-semibold uppercase tracking-[0.2em] transition hover:bg-on-primary hover:text-primary",
  card: "border border-ink/10 bg-bg p-8",
  input: "w-full border-0 border-b border-ink/25 bg-transparent px-0 py-3 text-ink placeholder:text-muted focus:border-ink",
  rule: "border-ink/10",

  Hero({ site, theme: t }) {
    const firstHours = site.hours[0];
    return (
      <section aria-labelledby="hero-title" className="relative overflow-hidden">
        <div className={`${t.container} relative flex flex-col items-center py-20 text-center sm:py-28`}>
          <ArchFrame />
          <Ornament />
          <p className={`${t.eyebrow} mt-6`}>{site.tagline}</p>
          <h1 id="hero-title" className="mt-6 max-w-4xl font-display text-6xl font-medium leading-[0.95] sm:text-7xl lg:text-8xl">
            {site.businessName}
          </h1>
          <p className="mt-6 font-display text-2xl italic text-muted sm:text-3xl">{site.heroHeadline}</p>
          <p className="mt-6 max-w-lg text-muted">{site.heroSubtext}</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <a href={site.primaryCta.href} className={t.btn}>
              <PhoneIcon className="size-4" /> {site.primaryCta.label}
            </a>
            {site.services.length > 0 && (
              <a href="#menu" className={t.btnAlt}>
                {nicheWords(site.niche).seeOffer} <ArrowIcon />
              </a>
            )}
          </div>
        </div>
        <div className={`border-y ${t.rule}`}>
          <dl className={`${t.container} grid divide-y ${t.rule} text-center sm:grid-cols-3 sm:divide-x sm:divide-y-0`}>
            {firstHours && (
              <div className="py-6">
                <dt className={t.eyebrow}>Hours</dt>
                <dd className="mt-2 font-display text-xl">
                  {firstHours.days} · {firstHours.time}
                </dd>
              </div>
            )}
            <div className="py-6">
              <dt className={t.eyebrow}>Address</dt>
              <dd className="mt-2 font-display text-xl">
                {site.address.street}, {site.address.city}
              </dd>
            </div>
            {site.phone && (
              <div className="py-6">
                <dt className={t.eyebrow}>Telephone</dt>
                <dd className="mt-2 font-display text-xl">
                  <a href={site.primaryCta.href}>{site.phone}</a>
                </dd>
              </div>
            )}
          </dl>
        </div>
      </section>
    );
  },

  Menu({ site, theme: t }) {
    if (site.services.length === 0) return null;
    return (
      <section id="menu" aria-labelledby="menu-title" className={t.section}>
        <div className={`${t.container} max-w-3xl`}>
          <div className="border border-ink/15 p-2">
            <div className="border border-ink/15 px-6 py-14 text-center sm:px-14">
              <p className={t.eyebrow}>{nicheWords(site.niche).offer}</p>
              <h2 id="menu-title" className={`${t.h2} mt-3`}>
                {site.servicesTitle}
              </h2>
              <Ornament className="mx-auto mt-6" />
              <ul className="mt-10 flex flex-col gap-8">
                {site.services.map((item) => (
                  <li key={item.name}>
                    <h3 className="font-display text-3xl font-medium">{item.name}</h3>
                    {item.description && <p className="mt-1 font-display text-lg italic text-muted">{item.description}</p>}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    );
  },
};
