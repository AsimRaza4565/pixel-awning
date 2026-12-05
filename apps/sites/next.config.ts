import { existsSync } from "node:fs";
import { resolve } from "node:path";
import type { NextConfig } from "next";

// Local settings live in the repository root's .env.local. On Vercel they come from
// the project's Environment Variables.
const rootEnv = resolve(process.cwd(), "../../.env.local");
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { unoptimized: true },
  transpilePackages: ["@pixel-awning/shared", "@pixel-awning/pipeline"],
  // Native and WebAssembly packages are loaded from node_modules at runtime, not bundled.
  serverExternalPackages: ["@duckdb/node-api", "@duckdb/node-bindings", "@electric-sql/pglite"],
  // DuckDB's duckdb.node loads libduckdb.so from its own folder at runtime. The file tracer
  // can't see that, so on Vercel the shared library was left out ("libduckdb.so: cannot open
  // shared object file"). Ship it with the route that runs searches.
  outputFileTracingIncludes: {
    "/api/admin/searches": [
      "../../node_modules/.pnpm/@duckdb+node-bindings-linux-x64@*/node_modules/@duckdb/node-bindings-linux-x64/**/*",
    ],
  },
  async headers() {
    // Keep demos and the dashboard out of search engines, as a header as well as a meta tag.
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
};

export default nextConfig;
