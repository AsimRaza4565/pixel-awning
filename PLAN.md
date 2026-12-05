# Plan

A pipeline that finds US small businesses with weak websites, builds each one a
demo redesign, and drafts an outreach email for a person to review and send.

## Flow

```
find ──> score ──> enrich ──> generate ──> build:sites ──> deploy ──> outreach ──> status
(leads)  (0–100)   (their site) (SiteConfig)  (static HTML)  (Cloudflare) (drafts)    (pipeline)
```

Each stage is a CLI command, reads and writes `data/leads.db`, and can be re-run.

## Layout

```
apps/sites/                 Next.js (App Router, static export): renders every demo
  app/page.tsx              index of demos (shown only in dev)
  app/[slug]/page.tsx       one demo, from data/sites/{slug}.json
  app/[slug]/opengraph-image.tsx
  components/sections/      Hero, Menu, About, Visit, Contact, Footer, ...
  themes/                   one file per theme
packages/shared/            Zod schemas, theme map, colour helpers, DB access
packages/pipeline/          CLI: find, score, enrich, generate, outreach, report, status
  fixtures/                 fictional businesses for --mock mode
data/leads.db               SQLite (Node's built-in node:sqlite)
data/sites/{slug}.json      one SiteConfig per lead
data/copy/{slug}.json       optional hand- or Claude-written copy that overrides templates
outreach/                   email drafts (never sent automatically)
exports/{slug}/             standalone site for a paying client
```

## Milestones

1. **Demos visible**: shared schema and DB, restaurant fixtures, sites app with three
   restaurant themes, `generate` from templates, `pnpm all --mock` then `pnpm dev`.
2. **Real leads**: `find` from Overture Maps, `score` (site checks + PageSpeed), `enrich`
   (fetch the business's own homepage politely).
3. **Outreach**: drafts, batch CSV, suppression list, `status`, `report`.
4. **Ship**: Cloudflare Pages deploy, `export` for paying clients, `audit:facts`.
5. **More niches**: themes for trades, salons, clinics.
