# Decisions

Each entry says what was decided and why.

1. **Leads come from Overture Maps, not Google Places.** Google's terms forbid copying
   and saving business names, addresses and reviews. Overture is openly licensed and
   includes websites, phones and emails. Its data is noisy, so the scorer and enricher
   check everything against the business's own site.
2. **Only businesses that have a website and an email are contacted.** The owner can't
   make US phone calls. Emails offer a Google Meet or Zoom call instead.
3. **US only, any city.** Cold email to businesses is opt-out in the US (CAN-SPAM).
   UK, EU and Canadian rules are stricter, so they stay off until reviewed.
4. **Demos are hosted on Cloudflare Pages (free plan).** Vercel's free plan is limited to
   non-commercial use and can remove projects without notice, which would break links
   already emailed. The site is a static export, so it runs on any static host.
5. **Copy is written by Claude Code in the session, or by templates.** There is no API
   key. `generate` uses per-niche templates filled with real data; a file in
   `data/copy/{slug}.json` overrides any field and is validated the same way.
6. **SQLite via Node's built-in `node:sqlite`.** It avoids compiling `better-sqlite3` on
   Windows. Needs Node 22.13 or later.
7. **TypeScript 6.0, not 7.** `eslint-config-next` supports TypeScript below 6.1.
8. **No photos in demos.** Copying a business's photos needs permission, and stock food
   photos look generic. Themes use CSS and SVG artwork; `images[]` is supported for
   later, with credits.
9. **Preview slugs end in a short hash** (`marigold-kitchen-a3f9`) so prospects can't
   guess each other's URLs, and the index of demos only renders in development.
10. **`noindex` meta, but no disallow-all `robots.txt`.** A crawler blocked by robots.txt
    never sees the noindex tag and may still list the URL; link previews in email and
    chat apps also need to fetch the page for its preview image.
11. **Restaurants first, with three restaurant themes** (warm-local, bold-diner,
    elegant-bistro). Themes for other niches come in milestone 5.
12. **Studio name is configurable** (`SENDER_BUSINESS`), with "Pixel Awning" as the
    placeholder until the owner picks a name.
