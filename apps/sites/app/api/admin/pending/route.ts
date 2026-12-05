import { NextResponse } from "next/server";
import { getDb, pendingLeadIds } from "@pixel-awning/shared/db";
import { isAdminRequest } from "@/lib/auth";

/** Leads whose websites haven't been checked yet, optionally for one search. */
export async function GET(request: Request) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const search = new URL(request.url).searchParams.get("search") ?? undefined;
  return NextResponse.json({ pending: await pendingLeadIds(await getDb(), search) });
}
