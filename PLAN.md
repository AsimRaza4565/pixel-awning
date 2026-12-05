# Plan

## Flow

```
Find (dashboard) ──> Overture Maps search ──> leads (Postgres)
   └─> browser queue: one request per lead ──> check website ──> score ──> build demo
Lead page ──> edit demo copy ──> email draft ──> Open in Gmail (you send) ──> status
```

## Layout

```
apps/sites/                    Next.js 16 app, deployed to Vercel
  app/d/[slug]/                public demo pages (+ link-preview image)
  app/admin/login/             password login
  app/admin/(dash)/            leads, lead detail, find, settings
  app/api/admin/               searches, pending, leads/[id]/check
  proxy.ts                     guards /admin and /api/admin
  themes/, components/         demo themes and sections
packages/shared/               Zod schemas, themes, colours, niches, Postgres access
packages/pipeline/             find (Overture via DuckDB), check, score, copy, outreach, CLI
```

## Milestones

1. Demos visible from fixtures. **Done.**
2. Real leads and dashboard on Vercel with Neon. **Built; Vercel run untested.**
3. Verify Overture search time on Vercel; fall back to a scheduled GitHub Action if it
   doesn't fit in 300 s.
4. Export a demo as a standalone site for a paying client.
5. More niches: themes for trades, salons, clinics.
