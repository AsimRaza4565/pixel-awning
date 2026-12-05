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
  async headers() {
    // Keep demos and the dashboard out of search engines, as a header as well as a meta tag.
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
};

export default nextConfig;
