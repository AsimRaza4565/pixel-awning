import type { Metadata } from "next";
import { listSites } from "@/lib/sites";

export const metadata: Metadata = {
  title: "Demos",
  robots: { index: false, follow: false },
};

/**
 * Lists every demo while developing. The deployed site shows nothing here, so one
 * prospect can't browse the others.
 */
export default function Index() {
  if (process.env.NODE_ENV !== "development") {
    return <main className="grid min-h-screen place-items-center bg-white font-sans text-neutral-500">Nothing to see here.</main>;
  }

  const sites = listSites();
  return (
    <main className="min-h-screen bg-neutral-50 px-6 py-14 font-sans text-neutral-900">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-bold tracking-tight">Demo sites</h1>
        <p className="mt-2 text-neutral-600">
          {sites.length} demos · only visible in development
        </p>
        {sites.length === 0 ? (
          <p className="mt-10 rounded-xl border border-dashed border-neutral-300 p-8 text-neutral-600">
            No demos yet. Run <code className="font-mono">pnpm all --mock</code> and refresh.
          </p>
        ) : (
          <ul className="mt-10 grid gap-5 sm:grid-cols-2">
            {sites.map((s) => (
              <li key={s.slug}>
                <a
                  href={`/${s.slug}/`}
                  className="block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-neutral-200 transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex h-24 items-end gap-2 p-4" style={{ background: s.palette.bg }}>
                    {[s.palette.primary, s.palette.accent, s.palette.text].map((c) => (
                      <span key={c} className="size-8 rounded-full ring-1 ring-black/10" style={{ background: c }} />
                    ))}
                  </div>
                  <div className="p-5">
                    <p className="text-lg font-semibold">{s.businessName}</p>
                    <p className="text-sm text-neutral-600">
                      {s.category} · {s.address.city}, {s.address.region}
                    </p>
                    <p className="mt-3 inline-block rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-700">
                      {s.theme}
                    </p>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
