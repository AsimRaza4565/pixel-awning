import { nicheWords } from "@pixel-awning/shared/niches";
import type { SiteConfig } from "@pixel-awning/shared/schema";
import { directionsUrl, fullAddress } from "@/lib/data";
import type { Theme } from "@/themes/types";
import { DemoForm } from "./DemoForm";
import { ArrowIcon, ClockIcon, MailIcon, PhoneIcon, PinIcon, StarIcon } from "./icons";

type P = { site: SiteConfig; theme: Theme };

export function Header({ site, theme: t }: P) {
  const links = [
    site.services.length > 0 && { href: "#menu", label: nicheWords(site.niche).offer },
    { href: "#about", label: "About" },
    { href: "#visit", label: "Visit" },
    { href: "#contact", label: "Contact" },
  ].filter((l): l is { href: string; label: string } => Boolean(l));

  return (
    <header className="relative z-20">
      <div className={`${t.container} flex items-center justify-between gap-6 py-5`}>
        <a href="#top" className="font-display text-xl leading-tight sm:text-2xl">
          {site.businessName}
        </a>
        <nav aria-label="Main" className="hidden items-center gap-7 text-sm font-medium md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="opacity-80 transition hover:opacity-100">
              {l.label}
            </a>
          ))}
          <a href={site.primaryCta.href} className={`${t.btn} !px-5 !py-2.5 !text-sm`}>
            <PhoneIcon className="size-4" />
            {site.phone ?? site.primaryCta.label}
          </a>
        </nav>
      </div>
    </header>
  );
}

export function Rating({ site, theme: t }: P) {
  if (site.rating === undefined) return null;
  return (
    <div className={`${t.section} !py-10`}>
      <div className={`${t.container} flex flex-col items-center gap-2 text-center`}>
        <div className="flex gap-1 text-primary" aria-hidden>
          {Array.from({ length: 5 }, (_, i) => (
            <StarIcon key={i} className={`size-6 ${i < Math.round(site.rating!) ? "" : "opacity-25"}`} />
          ))}
        </div>
        <p className="text-lg">
          Rated <strong>{site.rating.toFixed(1)}</strong> out of 5
          {site.reviewCount ? ` from ${site.reviewCount.toLocaleString("en-US")} reviews` : ""}
        </p>
      </div>
    </div>
  );
}

export function About({ site, theme: t }: P) {
  const facts = [
    { icon: <PinIcon />, label: "Address", value: fullAddress(site) },
    site.phone && { icon: <PhoneIcon />, label: "Phone", value: site.phone, href: site.primaryCta.href },
    site.email && { icon: <MailIcon />, label: "Email", value: site.email, href: `mailto:${site.email}` },
  ].filter(Boolean) as Array<{ icon: React.ReactNode; label: string; value: string; href?: string }>;

  return (
    <section id="about" aria-labelledby="about-title" className={t.sectionAlt}>
      <div className={`${t.container} grid gap-12 md:grid-cols-[1.4fr_1fr] md:items-center`}>
        <div>
          <p className={t.eyebrow}>About</p>
          <h2 id="about-title" className={`${t.h2} mt-3`}>
            {site.aboutTitle}
          </h2>
          <p className={`${t.lead} mt-6`}>{site.about}</p>
        </div>
        <ul className={`${t.card} flex flex-col gap-5`}>
          {facts.map((f) => (
            <li key={f.label} className="flex gap-4">
              <span className="mt-0.5 shrink-0 text-primary">{f.icon}</span>
              <span>
                <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-muted">{f.label}</span>
                {f.href ? (
                  <a href={f.href} className="font-medium underline-offset-4 hover:underline">
                    {f.value}
                  </a>
                ) : (
                  <span className="font-medium">{f.value}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Decorative street-map motif; the real directions link sits beside it. */
function MapArt() {
  return (
    <svg viewBox="0 0 400 260" className="h-full w-full" aria-hidden preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="260" className="fill-surface" />
      <g className="stroke-ink" strokeOpacity="0.12" strokeWidth="14" fill="none">
        <path d="M-10 70 H410" />
        <path d="M-10 190 H410" />
        <path d="M90 -10 V270" />
        <path d="M290 -10 V270" />
      </g>
      <g className="stroke-ink" strokeOpacity="0.07" strokeWidth="6" fill="none">
        <path d="M-10 130 H410" />
        <path d="M190 -10 V270" />
        <path d="M-10 260 L170 -10" />
      </g>
      <circle cx="200" cy="130" r="38" className="fill-primary" fillOpacity="0.15" />
      <path
        d="M200 100c-13 0-23 10-23 23 0 17 23 37 23 37s23-20 23-37c0-13-10-23-23-23Z"
        className="fill-primary"
      />
      <circle cx="200" cy="123" r="8" className="fill-on-primary" />
    </svg>
  );
}

export function Visit({ site, theme: t }: P) {
  return (
    <section id="visit" aria-labelledby="visit-title" className={t.section}>
      <div className={t.container}>
        <p className={t.eyebrow}>Visit</p>
        <h2 id="visit-title" className={`${t.h2} mt-3`}>
          Hours &amp; location
        </h2>
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          <div className={t.card}>
            <h3 className="flex items-center gap-2 font-semibold">
              <ClockIcon className="size-5 text-primary" /> Opening hours
            </h3>
            {site.hours.length > 0 ? (
              <dl className="mt-5 divide-y divide-current/10">
                {site.hours.map((h) => (
                  <div key={h.days} className="flex justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <dt className="font-medium">{h.days}</dt>
                    <dd className={h.time === "Closed" ? "text-muted" : ""}>{h.time}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-5 text-muted">Call us for today&apos;s hours.</p>
            )}
          </div>
          <div className={`${t.card} flex flex-col`}>
            <h3 className="flex items-center gap-2 font-semibold">
              <PinIcon className="size-5 text-primary" /> Find us
            </h3>
            <address className="mt-5 not-italic leading-relaxed">
              {site.address.street}
              <br />
              {site.address.city}, {site.address.region} {site.address.postcode}
            </address>
            {site.phone && (
              <a href={site.primaryCta.href} className="mt-3 font-medium underline-offset-4 hover:underline">
                {site.phone}
              </a>
            )}
            <div className="mt-auto pt-6">
              <a href={directionsUrl(site)} className={t.btnAlt} target="_blank" rel="noopener noreferrer">
                Get directions <ArrowIcon />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </div>
          </div>
          <div className={`${t.card} !p-0 min-h-56 overflow-hidden`}>
            <MapArt />
          </div>
        </div>
      </div>
    </section>
  );
}

export function CallBand({ site, theme: t }: P) {
  return (
    <section aria-label="Call us" className="bg-primary text-on-primary">
      <div className={`${t.container} flex flex-col items-start justify-between gap-6 py-14 md:flex-row md:items-center`}>
        <div>
          <p className="font-display text-3xl sm:text-4xl">Plan your visit to {site.businessName}</p>
          <p className="mt-2 opacity-85">{fullAddress(site)}</p>
        </div>
        <a href={site.primaryCta.href} className={t.btnInverse}>
          <PhoneIcon className="size-5" />
          {site.primaryCta.label}
        </a>
      </div>
    </section>
  );
}

export function Contact({ site, theme: t }: P) {
  return (
    <section id="contact" aria-labelledby="contact-title" className={t.sectionAlt}>
      <div className={`${t.container} grid gap-12 md:grid-cols-[1fr_1.4fr]`}>
        <div>
          <p className={t.eyebrow}>Contact</p>
          <h2 id="contact-title" className={`${t.h2} mt-3`}>
            Send a message
          </h2>
          <p className={`${t.lead} mt-6`}>
            {nicheWords(site.niche).contactAsk} Send a note
            {site.phone ? (
              <>
                {" "}or call <a href={site.primaryCta.href} className="font-semibold underline underline-offset-4">{site.phone}</a>
              </>
            ) : null}
            .
          </p>
        </div>
        <DemoForm inputClass={t.input} buttonClass={t.btn} />
      </div>
    </section>
  );
}

export function Footer({ site, theme: t, studio }: P & { studio: string }) {
  return (
    <footer className={`${t.section} !pb-28 !pt-14 md:!pb-12`}>
      <div className={`${t.container} flex flex-col gap-8 border-t ${t.rule} pt-10 md:flex-row md:justify-between`}>
        <div>
          <p className="font-display text-2xl">{site.businessName}</p>
          <p className="mt-2 text-muted">{fullAddress(site)}</p>
          {site.phone && (
            <a href={site.primaryCta.href} className="mt-1 inline-block text-muted hover:text-ink">
              {site.phone}
            </a>
          )}
        </div>
        <div className="text-sm text-muted md:text-right">
          {site.hours.slice(0, 3).map((h) => (
            <p key={h.days}>
              {h.days}: {h.time}
            </p>
          ))}
          <p className="mt-4">Website concept by {studio}</p>
        </div>
      </div>
    </footer>
  );
}

export function StickyCall({ site }: { site: SiteConfig }) {
  return (
    <a
      href={site.primaryCta.href}
      className="fixed inset-x-4 bottom-4 z-40 flex items-center justify-center gap-2 rounded-full bg-primary py-4 font-semibold text-on-primary shadow-[0_10px_30px_-8px_rgba(0,0,0,0.45)] md:hidden"
    >
      <PhoneIcon className="size-5" />
      {site.phone ? "Call now" : site.primaryCta.label}
    </a>
  );
}
