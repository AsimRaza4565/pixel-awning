import { parseArgs } from "node:util";
import { openDb } from "@glowup/shared/db";
import { find } from "./commands/find";
import { generate } from "./commands/generate";
import { report } from "./commands/report";
import { score } from "./commands/score";
import { status } from "./commands/status";

const HELP = `glowup pipeline

  pnpm find      [--mock] [--niche restaurant] [--location "Austin, TX"] [--limit 50]
  pnpm score     [--slug <slug>]
  pnpm generate  [--min-score 60]
  pnpm status    <slug> <found|demo_built|drafted|contacted|replied|won|lost|suppressed> [--note "..."]
  pnpm report
  pnpm all       [--mock] [--niche ...] [--location ...] [--min-score 60]
`;

function main(): void {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      mock: { type: "boolean", default: false },
      niche: { type: "string", default: "restaurant" },
      location: { type: "string" },
      limit: { type: "string", default: "50" },
      slug: { type: "string" },
      "min-score": { type: "string" },
      note: { type: "string" },
      help: { type: "boolean", short: "h", default: false },
    },
  });

  const [command, ...rest] = positionals;
  if (!command || values.help) {
    console.log(HELP);
    return;
  }

  const minScore = Number(values["min-score"] ?? 0);
  const limit = Number(values.limit);
  if (Number.isNaN(minScore) || Number.isNaN(limit)) throw new Error("--min-score and --limit take numbers.");
  const findOpts = { mock: values.mock, niche: values.niche, location: values.location, limit };

  const db = openDb();
  try {
    switch (command) {
      case "find":
        return find(db, findOpts);
      case "score":
        return score(db, { slug: values.slug });
      case "generate":
        return generate(db, { minScore });
      case "status":
        return status(db, rest[0], rest[1], values.note);
      case "report":
        return report(db);
      case "all":
        find(db, findOpts);
        score(db, {});
        generate(db, { minScore });
        report(db);
        console.log("Next: pnpm dev, then open http://localhost:3000");
        return;
      default:
        throw new Error(`Unknown command "${command}".\n\n${HELP}`);
    }
  } finally {
    db.close();
  }
}

try {
  main();
} catch (err) {
  console.error(`\n${(err as Error).message}\n`);
  process.exitCode = 1;
}
