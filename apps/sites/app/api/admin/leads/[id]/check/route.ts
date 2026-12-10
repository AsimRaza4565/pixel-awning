import { NextResponse } from "next/server";
import { getDb, isListed } from "@pixel-awning/shared/db";
import { processLead } from "@pixel-awning/pipeline/process";
import { isAdminRequest } from "@/lib/auth";

export const maxDuration = 300;

/** Check one lead's website, score it and build its demo. Takes 10–90 seconds. */
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const { id } = await params;
  try {
    const r = await processLead(await getDb(), id);
    return NextResponse.json({
      id: r.lead.id,
      name: r.lead.name,
      score: r.score ?? null,
      /** Scores high enough to go on the leads list. */
      listed: r.checkState === "done" && !r.signals?.closed && isListed(r.score),
      state: r.checkState,
      error: r.checkError ?? null,
      closed: r.signals?.closed ?? null,
      hasEmail: Boolean(r.lead.email ?? r.enrichment?.emails[0]),
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
