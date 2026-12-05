import { existsSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { ROOT } from "./paths";

const envFile = join(ROOT, ".env.local");
if (existsSync(envFile)) process.loadEnvFile(envFile);

/** An env var that may be unset or empty; empty counts as unset. */
const optional = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() ? v.trim() : undefined));

const ConfigSchema = z.object({
  SENDER_NAME: optional,
  SENDER_BUSINESS: optional.transform((v) => v ?? "Pixel Awning"),
  SENDER_EMAIL: optional,
  SENDER_ADDRESS: optional,
  PRICE_ONE_TIME: optional.transform((v) => v ?? "$149"),
  PRICE_MONTHLY: optional,
  PREVIEW_BASE_URL: optional.transform((v) => (v ?? "http://localhost:3000").replace(/\/+$/, "")),
  PAGESPEED_API_KEY: optional,
  CLOUDFLARE_API_TOKEN: optional,
  CLOUDFLARE_ACCOUNT_ID: optional,
});

export type Config = z.infer<typeof ConfigSchema>;
export const config: Config = ConfigSchema.parse(process.env);
