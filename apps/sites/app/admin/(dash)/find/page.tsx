import { getDb, listSearches } from "@pixel-awning/shared/db";
import { NICHES, NICHE_IDS } from "@pixel-awning/shared/niches";
import { MIN_LEAD_SCORE } from "@pixel-awning/shared/score";
import { FindRunner } from "@/components/admin/FindRunner";

export default async function FindPage() {
  const searches = await listSearches(await getDb(), 30);
  const unfinished = searches.filter((s) => s.pending > 0).map((s) => ({ id: s.id, location: s.location, pending: s.pending }));
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Find businesses</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Searches Overture Maps for businesses in a US city, checks each website, and lists the ones scoring {MIN_LEAD_SCORE} or more.
      </p>
      <div className="mt-6">
        <FindRunner niches={NICHE_IDS.map((id) => ({ id, label: NICHES[id].label }))} unfinished={unfinished} minScore={MIN_LEAD_SCORE} />
      </div>

      {searches.length > 0 && (
        <section className="mt-10">
          <h2 className="font-semibold">Recent searches</h2>
          <ul className="mt-3 divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white text-sm">
            {searches.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <span>
                  <span className="font-medium">{s.location}</span>
                  <span className="text-neutral-500"> · {new Date(s.createdAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</span>
                </span>
                <span className={s.status === "failed" ? "text-red-700" : "text-neutral-600"}>
                  {s.status === "failed" ? `Failed: ${s.error}` : s.status === "running" ? "Running…" : `${s.found} found${s.pending ? ` · ${s.pending} not checked` : ""}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
