import { existsSync } from "node:fs";
import { resolve } from "node:path";
import type { NextConfig } from "next";

// Settings live in the repository root's .env.local, shared with the pipeline.
const rootEnv = resolve(process.cwd(), "../../.env.local");
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const nextConfig: NextConfig = {
  // Plain static files: any static host (Cloudflare Pages) can serve every demo.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  transpilePackages: ["@glowup/shared"],
  env: {
    PREVIEW_BASE_URL: (process.env.PREVIEW_BASE_URL || "http://localhost:3000").replace(/\/+$/, ""),
  },
};

export default nextConfig;
