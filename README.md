# glowup

Finds US small businesses with weak websites, builds each one a free redesign concept,
and drafts an outreach email for you to review and send yourself.

Status: **milestone 1 of 5** (see [PLAN.md](PLAN.md)). Demo sites and the mock pipeline
work. Finding real businesses, outreach drafts and deployment come next.

## Setup

Needs Node 22.13+ and pnpm.

```bash
pnpm install
pnpm all --mock      # load 8 fictional restaurants, score them, build their demo configs
pnpm dev             # open http://localhost:3000
```

The index page at `/` lists every demo. It only appears in development; the deployed
site shows nothing there, so one business can't browse the others.

To set your name, studio and prices, copy `.env.example` to `.env.local` and fill it in.
No API keys are needed yet.

## Commands

| Command | What it does |
|---|---|
| `pnpm all --mock` | Runs find → score → generate → report with fixture data |
| `pnpm find --mock` | Loads the fictional restaurants into `data/leads.db` |
| `pnpm score [--slug x]` | Scores each lead 0–100 for how much it needs a new site, with reasons |
| `pnpm generate [--min-score 60]` | Writes one demo config per lead to `data/sites/` |
| `pnpm report` | Prints the pipeline as a table |
| `pnpm status <slug> <status>` | Moves a lead along: `contacted`, `replied`, `won`, `lost`, `suppressed` |
| `pnpm dev` | Runs the demo sites locally |
| `pnpm build:sites` | Builds every demo as static files in `apps/sites/out/` |
| `pnpm test` / `pnpm typecheck` / `pnpm lint` | Checks |

Setting a lead to `suppressed` also adds its email to the do-not-contact list.

## How demos are made

- One Next.js app renders every demo from its JSON config, so a single deploy serves
  them all at `/<slug>/`. Slugs end in a short hash so they can't be guessed.
- Copy is built from templates using only facts found about the business. To improve
  a demo's wording, put a file at `data/copy/<slug>.json` with any of `tagline`,
  `heroHeadline`, `heroSubtext`, `servicesTitle`, `aboutTitle`, `about`, `services` or
  `theme`, then run `pnpm generate`. It is validated against the same length limits.
  You can ask Claude Code to write these files for you.
- Every demo carries a "concept, not the official site" banner, a `noindex` tag, a
  demo-only contact form, a tap-to-call button and its own link-preview image.

## Themes

| Theme | For |
|---|---|
| `warm-local` | Cafés, bakeries, brunch, family restaurants |
| `bold-diner` | Barbecue, pizza, burgers, tacos |
| `elegant-bistro` | Bistros, wine bars, ramen, fine dining |

The theme is picked from the business category and can be overridden in a copy file.
If the business's own brand colour is readable (WCAG AA), it replaces the theme's main colour.

See [DECISIONS.md](DECISIONS.md) for why things are built the way they are.
