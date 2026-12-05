import { nicheWords } from "@pixel-awning/shared/niches";
import { ArrowIcon, ClockIcon, PhoneIcon, PinIcon } from "@/components/icons";
import { fraunces, inter } from "@/lib/fonts";
import type { Theme } from "./types";

/** Arch with a rising sun and leaves: warm, hand-made, not a stock photo. */
function SunArch() {
  return (
    <svg viewBox="0 0 400 480" className="h-full w-full" aria-hidden>
      <defs>
        <clipPath id="arch">
          <path d="M0 200C0 90 90 0 200 0s200 90 200 200v280H0Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#arch)">
        <rect width="400" height="480" className="fill-primary" />
        {[260, 210, 160, 110].map((r, i) => (
          <circle key={r} cx="200" cy="380" r={r} className="fill-on-primary" fillOpacity={0.06 + i * 0.05} />
        ))}
        <circle cx="200" cy="380" r="60" className="fill-on-primary" fillOpacity="0.85" />
        <rect y="380" width="400" height="100" className="fill-accent" />
        <g className="fill-accent">
          <path d="M60 380c0-50 30-80 60-90-5 40-25 75-60 90Z" />
          <path d="M340 380c0-55-35-85-65-95 5 45 30 80 65 95Z" />
          <path d="M100 380c5-30 25-48 45-52-4 24-20 44-45 52Z" fillOpacity="0.8" />
        </g>
      </g>
    </svg>
  );
}

export const warmLocal: Theme = {
  id: "warm-local",
  fonts: `${fraunces.variable} ${inter.variable}`,
  displayFont: "var(--font-fraunces)",
  bodyFont: "var(--font-inter)",
  page: "font-body text-[17px] leading-relaxed",
  container: "mx-auto w-full max-w-6xl px-5 sm:px-8",
  section: "py-20 sm:py-28",
  sectionAlt: "bg-surface py-20 sm:py-28",
  eyebrow: "text-sm font-semibold uppercase tracking-[0.18em] text-primary",
  h2: "font-display text-4xl font-semibold tracking-tight sm:text-5xl",
  lead: "text-lg text-muted",
  btn: "inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-on-primary shadow-sm transition hover:brightness-110",
  btnAlt:
    "inline-flex items-center justify-center gap-2 rounded-full border border-ink/20 px-6 py-3.5 font-semibold transition hover:bg-ink/5",
  btnInverse:
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-on-primary px-7 py-4 font-semibold text-primary transition hover:opacity-90",
  card: "rounded-3xl bg-bg p-7 shadow-[0_1px_0_rgba(0,0,0,0.04)] ring-1 ring-ink/5",
  input: "w-full rounded-2xl border border-ink/15 bg-bg px-4 py-3 text-ink placeholder:text-muted focus:border-primary",
  rule: "border-ink/10",

  Hero({ site, theme: t }) {
    const today = site.hours.slice(0, 2);
    return (
      <section aria-labelledby="hero-title" className="relative overflow-hidden pb-20 pt-6 sm:pb-28 sm:pt-10">
        <div className={`${t.container} grid items-center gap-14 md:grid-cols-[1.1fr_0.9fr]`}>
          <div>
            <p className={t.eyebrow}>{site.tagline}</p>
            <h1 id="hero-title" className="mt-5 font-display text-5xl font-semibold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
              {site.businessName}
            </h1>
            <p className="mt-6 font-display text-2xl italic text-ink/80 sm:text-3xl">{site.heroHeadline}</p>
            <p className="mt-5 max-w-xl text-lg text-muted">{site.heroSubtext}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href={site.primaryCta.href} className={t.btn}>
                <PhoneIcon /> {site.primaryCta.label}
              </a>
              {site.services.length > 0 && (
                <a href="#menu" className={t.btnAlt}>
                  {nicheWords(site.niche).seeOffer} <ArrowIcon />
                </a>
              )}
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-sm md:max-w-none">
            <div className="aspect-[5/6] w-full">
              <SunArch />
            </div>
            <div className="absolute -bottom-6 left-1/2 w-[85%] -translate-x-1/2 rounded-2xl bg-bg p-5 shadow-xl ring-1 ring-ink/5 sm:-left-6 sm:w-72 sm:translate-x-0">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <PinIcon className="size-4 text-primary" /> {site.address.street}, {site.address.city}
              </p>
              {today.map((h) => (
                <p key={h.days} className="mt-2 flex items-center gap-2 text-sm text-muted">
                  <ClockIcon className="size-4 text-accent" /> {h.days} · {h.time}
                </p>
              ))}
            </div>
          </div>
        </div>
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
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {site.services.map((item, i) => (
              <li key={item.name} className="group rounded-3xl bg-surface p-7 transition hover:-translate-y-0.5">
                <span
                  aria-hidden
                  className={`mb-5 inline-block size-3 rounded-full ${i % 2 ? "bg-accent" : "bg-primary"}`}
                />
                <h3 className="font-display text-2xl font-semibold">{item.name}</h3>
                {item.description && <p className="mt-2 text-muted">{item.description}</p>}
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  },
};
