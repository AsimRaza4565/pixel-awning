import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, pendingLeadIds } from "@pixel-awning/shared/db";
import { NICHE_IDS } from "@pixel-awning/shared/niches";
import { runSearch } from "@pixel-awning/pipeline/find";
import { isAdminRequest } from "@/lib/auth";

export const maxDuration = 300;

const Body = z.object({
  niche: z.enum(NICHE_IDS as [string, ...string[]]),
  location: z.string().trim().min(2).max(100),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

/** Start a search: find businesses in a city and store them as leads to check. */
export async function POST(request: Request) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Enter a city, e.g. Austin, TX" }, { status: 400 });

  const sql = await getDb();
  try {
    const { niche, location, limit } = parsed.data;
    const result = await runSearch(sql, niche as (typeof NICHE_IDS)[number], location, limit);
    return NextResponse.json({ ...result, pending: await pendingLeadIds(sql, result.searchId) });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
