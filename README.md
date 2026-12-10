# Pixel Awning

Finds US small businesses with weak websites, builds each one a free redesign concept,
and drafts an outreach email for you to review and send yourself. Everything is run from
a password-protected dashboard at `/admin`; demos are served at `/d/<slug>`.

## Use it (on Vercel)

1. **Find businesses**: pick a type and a US city, e.g. `Austin, TX`. The search runs on
   the server; then each website is checked from your browser tab, three at a time. Keep
   the tab open. If you close it, use **Continue** later.
2. **Leads**: only businesses scoring **40 or more** (0–100, higher means the site needs
   more help) are listed, highest first; at equal scores, the ones with an email come
   first. Lower scores sit under **Below 40**: their sites don't need much work. Open a
   lead to see what's wrong with their site, the demo, and an email draft.
3. **Edit the demo** if you want better wording or their real menu. Name, address, phone
   and hours always come from real data.
4. **Open in Gmail**, read it, send it yourself, then mark the lead **Contacted**.
5. **Do not contact** blocks that email and website from all future searches.

Fill in **Settings** first. Your name and postal address are required in every email.

## Deploy

1. Import the GitHub repo in Vercel. Set **Root Directory** to `apps/sites`.
2. In the project's **Storage** tab, add **Neon** (free). It sets `DATABASE_URL`.
3. Under **Settings → Environment Variables**, add `ADMIN_PASSWORD`, `SESSION_SECRET`
   and, optionally, `PAGESPEED_API_KEY` (see `.env.example`).
4. Deploy. Tables are created on first use.

## Run locally

Needs Node 22.13+ and pnpm.

```bash
pnpm install
pnpm dev             # http://localhost:3000/admin (no password locally)
```

With no `DATABASE_URL`, data is stored in `data/pglite/`. There is also a CLI:
`pnpm cli find --location "Austin, TX"`, `pnpm cli check`, `pnpm cli report`.

Checks: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`.

## How leads are scored

Points per problem found on their site (capped at 100); 40+ is listed.

| Problem | Points |
| --- | --- |
| Site didn't load (after a retry), shows a security warning, or is parked | 40 |
| Not built for phones · uses Flash | 30 each |
| Built with frames · made with a discontinued builder (FrontPage, iWeb, GoLive, Muse) · no https | 20 each |
| Very slow on phones (Google score under 25) / slow (under 50) | 15 / 10 |
| Footer © 6+ years old / 3–5 years old | 15 / 10 |
| Phone number can't be tapped to call | 10 |

So a broken site, or one serious problem plus another, makes the list; a modern site
that's merely slow doesn't. The line is `MIN_LEAD_SCORE` in `packages/shared/src/score.ts`.
When the points change, bump `SCORE_VERSION` in the scorer: saved leads are re-scored
from their stored check results the next time the dashboard opens.

## How demos are made

- One Next.js app renders every demo from the database. Slugs end in a short hash so
  prospects can't guess each other's URLs.
- Copy is built from templates using only facts found about the business.
- Every demo carries a "concept, not the official site" banner, `noindex`, a demo-only
  contact form, a tap-to-call button and its own link-preview image.
- Themes: `warm-local` (cafés, bakeries), `bold-diner` (barbecue, pizza, tacos),
  `elegant-bistro` (bistros, wine bars, ramen). If the business's own brand colour is
  readable (WCAG AA), it replaces the theme's main colour.

See [PLAN.md](PLAN.md) and [DECISIONS.md](DECISIONS.md).
