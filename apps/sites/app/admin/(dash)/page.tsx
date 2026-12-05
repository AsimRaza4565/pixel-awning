import Link from "next/link";
import { getDb, leadCounts, listLeads, listSearches } from "@pixel-awning/shared/db";
import { LEAD_STATUSES, type LeadStatus } from "@pixel-awning/shared/schema";
import { btn, btnSecondary, card, ScoreBadge, STATUS_LABEL, StatusBadge } from "@/components/admin/ui";
import { demoPath } from "@/lib/data";
import { loadSampleAction } from "../actions";

type Props = { searchParams: Promise<{ status?: string; search?: string }> };

const ACTIVE: LeadStatus[] = ["new", "contacted", "replied"];

export default async function LeadsPage({ searchParams }: Props) {
  const { status, search } = await searchParams;
  const sql = await getDb();
  const statusFilter = (LEAD_STATUSES as readonly string[]).includes(status ?? "") ? [status as LeadStatus] : ACTIVE;
  const [leads, counts, searches] = await Promise.all([
    listLeads(sql, { statuses: statusFilter, searchId: search }),
    leadCounts(sql),
    listSearches(sql, 30),
  ]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  if (total === 0) {
    return (
      <div className={`${card} mx-auto max-w-lg text-center`}>
        <h1 className="text-xl font-semibold">No leads yet</h1>
        <p className="mt-2 text-neutral-600">Find real businesses in a US city, or load eight fictional restaurants to try things out.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/admin/find" className={btn}>
            Find businesses
          </Link>
          <form action={loadSampleAction}>
            <button type="submit" className={btnSecondary}>
              Load sample data
            </button>
          </form>
        </div>
      </div>
    );
  }

  const tab = (s: LeadStatus | undefined, text: string, n?: number) => {
    const active = s ? status === s : !status;
    const qs = new URLSearchParams({ ...(s ? { status: s } : {}), ...(search ? { search } : {}) });
    return (
      <Link
        key={text}
        href={`/admin${qs.size ? `?${qs}` : ""}`}
        className={`rounded-full px-3 py-1 text-sm ${active ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-200"}`}
      >
        {text}
        {n !== undefined && <span className="ml-1.5 opacity-60">{n}</span>}
      </Link>
    );
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
          <p className="mt-1 text-sm text-neutral-500">Highest score first: these need a new website most.</p>
        </div>
        <Link href="/admin/find" className={btn}>
          Find businesses
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["new", "contacted", "replied", "won"] as const).map((s) => (
          <div key={s} className={card}>
            <p className="text-sm text-neutral-500">{STATUS_LABEL[s]}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{counts[s] ?? 0}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {tab(undefined, "Active")}
        {LEAD_STATUSES.map((s) => tab(s, STATUS_LABEL[s], counts[s] ?? 0))}
        {searches.length > 0 && (
          <form className="ml-auto" action="/admin">
            {status && <input type="hidden" name="status" value={status} />}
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
                  Nothing here.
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
