# Pixel Awning

Finds US small businesses with weak websites, builds each one a free redesign concept,
and drafts an outreach email for you to review and send yourself. Everything is run from
a password-protected dashboard at `/admin`; demos are served at `/d/<slug>`.

## Use it (on Vercel)

1. **Find businesses**: pick a type and a US city, e.g. `Austin, TX`. The search runs on
   the server; then each website is checked from your browser tab, three at a time. Keep
   the tab open. If you close it, use **Continue** later.
2. **Leads**: sorted by score (0–100, higher means the site needs more help). Open one to see
   what's wrong with their site, the demo, and an email draft.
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
`pnpm cli sample`, `pnpm cli find --location "Austin, TX"`, `pnpm cli check`, `pnpm cli report`.

Checks: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`.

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
