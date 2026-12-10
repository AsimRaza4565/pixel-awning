import Link from "next/link";
import { ACTIVE_VIEWS, getDb, leadCounts, listLeads, listSearches, type LeadView } from "@pixel-awning/shared/db";
import { MIN_LEAD_SCORE } from "@pixel-awning/shared/score";
import { rescoreIfOutdated } from "@pixel-awning/pipeline/process";
import { btn, card, ScoreBadge, STATUS_LABEL, StatusBadge } from "@/components/admin/ui";
import { demoPath } from "@/lib/data";

type Props = { searchParams: Promise<{ view?: string; status?: string; search?: string }> };

const VIEW_LABEL: Record<LeadView, string> = {
  ...STATUS_LABEL,
  low: `Below ${MIN_LEAD_SCORE}`,
  unchecked: "Not checked",
};

/** Tab order: the work first, then the leads set aside. */
const TABS: LeadView[] = ["new", "contacted", "replied", "won", "lost", "low", "unchecked", "skipped", "suppressed"];

const INTRO: Partial<Record<LeadView | "active", string>> = {
  active: `Businesses scoring ${MIN_LEAD_SCORE} or more, whose websites need real work, plus the ones you're talking to. Highest score first.`,
  new: `Businesses scoring ${MIN_LEAD_SCORE} or more that you haven't contacted yet. Highest score first.`,
  low: `Checked, but scored under ${MIN_LEAD_SCORE}: their websites don't need much work, so they're kept off your list.`,
  unchecked: "Websites not checked yet, or the check failed. Continue them from Find businesses, or open one to re-check it.",
};

export default async function LeadsPage({ searchParams }: Props) {
  const params = await searchParams;
  const search = params.search || undefined;
  // "status" is the older name for "view"; old links keep working.
  const requested = params.view ?? params.status;
  const view = TABS.includes(requested as LeadView) ? (requested as LeadView) : undefined;
  const sql = await getDb();
  await rescoreIfOutdated(sql);
  const [leads, counts, searches] = await Promise.all([
    listLeads(sql, { views: view ? [view] : ACTIVE_VIEWS, searchId: search }),
    leadCounts(sql, search),
    listSearches(sql, 30),
  ]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  if (total === 0 && !search) {
    return (
      <div className={`${card} mx-auto max-w-lg text-center`}>
        <h1 className="text-xl font-semibold">No leads yet</h1>
        <p className="mt-2 text-neutral-600">Find real businesses in a US city to get started.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/admin/find" className={btn}>
            Find businesses
          </Link>
        </div>
      </div>
    );
  }

  const href = (v: LeadView | undefined) => {
    const qs = new URLSearchParams({ ...(v ? { view: v } : {}), ...(search ? { search } : {}) });
    return `/admin${qs.size ? `?${qs}` : ""}`;
  };

  const tab = (v: LeadView | undefined, text: string, n?: number) => (
    <Link
      key={text}
      href={href(v)}
      className={`rounded-full px-3 py-1 text-sm ${view === v ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-200"}`}
    >
      {text}
      {n !== undefined && <span className="ml-1.5 opacity-60">{n}</span>}
    </Link>
  );

  const low = counts.low ?? 0;
  const unchecked = counts.unchecked ?? 0;
  const empty =
    !view || view === "new" ? (
      <>
        No business scores {MIN_LEAD_SCORE} or more here yet.
        {low > 0 && (
          <>
            {" "}
            {low} checked {low === 1 ? "business" : "businesses"} scored lower:{" "}
            <Link href={href("low")} className="underline">
              see {VIEW_LABEL.low}
            </Link>
            .
          </>
        )}
        {unchecked > 0 && (
          <>
            {" "}
            {unchecked} {unchecked === 1 ? "isn't" : "aren't"} checked yet:{" "}
            <Link href="/admin/find" className="underline">
              continue checking
            </Link>
            .
          </>
        )}
      </>
    ) : (
      "Nothing here."
    );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
          <p className="mt-1 max-w-2xl text-sm text-neutral-500">{INTRO[view ?? "active"] ?? `Leads marked ${VIEW_LABEL[view!]}.`}</p>
        </div>
        <Link href="/admin/find" className={btn}>
          Find businesses
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["new", "contacted", "replied", "won"] as const).map((s) => (
          <Link key={s} href={href(s)} className={`${card} hover:border-neutral-300`}>
            <p className="text-sm text-neutral-500">
              {STATUS_LABEL[s]}
              {s === "new" && <span className="text-neutral-400"> · {MIN_LEAD_SCORE}+</span>}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{counts[s] ?? 0}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {tab(undefined, "Active")}
        {TABS.filter((v) => v !== "unchecked" || unchecked > 0 || view === "unchecked").map((v) => tab(v, VIEW_LABEL[v], counts[v] ?? 0))}
        {searches.length > 0 && (
          <form className="ml-auto" action="/admin">
            {view && <input type="hidden" name="view" value={view} />}
            <label className="sr-only" htmlFor="search">
              Search
            </label>
            <select id="search" name="search" defaultValue={search ?? ""} className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm">
              <option value="">All searches</option>
              {searches.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.location} · {s.found} found
                </option>
              ))}
            </select>
            <button type="submit" className="ml-2 text-sm text-neutral-600 underline">
              Filter
            </button>
          </form>
        )}
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="px-4 py-3 font-medium">Score</th>
              <th className="px-4 py-3 font-medium">Business</th>
              <th className="px-4 py-3 font-medium">Main problem</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {leads.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-neutral-500">
                  {empty}
                </td>
              </tr>
            )}
            {leads.map((r) => {
              const email = r.lead.email ?? r.enrichment?.emails[0];
              const top = r.scoreReasons.filter((x) => !x.bonus)[0]?.reason;
              return (
                <tr key={r.lead.id} className="align-top hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    <ScoreBadge score={r.score} />
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/admin/leads/${encodeURIComponent(r.lead.id)}`} className="font-medium hover:underline">
                      {r.lead.name}
                    </Link>
                    <p className="text-neutral-500">
                      {r.lead.category} · {r.lead.address.city}, {r.lead.address.region}
                    </p>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-neutral-600">
                    {r.checkState === "pending" ? (
                      <span className="text-neutral-400">Not checked yet</span>
                    ) : r.checkState === "error" ? (
                      <span className="text-red-700">Check failed</span>
                    ) : r.signals?.closed ? (
                      <span className="text-amber-700">Looks closed</span>
                    ) : (
                      (top ?? "No problems found")
                    )}
                  </td>
                  <td className="px-4 py-3 text-neutral-600">{email ?? <span className="text-neutral-400">None found</span>}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {r.site && (
                      <a href={demoPath(r.slug)} target="_blank" rel="noopener noreferrer" className="mr-3 text-neutral-600 hover:text-neutral-900 hover:underline">
                        Demo ↗
                      </a>
                    )}
                    <Link href={`/admin/leads/${encodeURIComponent(r.lead.id)}`} className="font-medium hover:underline">
                      Open
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
