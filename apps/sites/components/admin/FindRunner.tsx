"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { STATE_CODES, US_CITIES } from "@/lib/cities";
import { btn, btnSecondary, card, input, label } from "./ui";

interface Niche {
  id: string;
  label: string;
}

interface Checked {
  id: string;
  name: string;
  score: number | null;
  /** Scored high enough to go on the leads list. */
  listed?: boolean;
  state: string;
  error: string | null;
  /** Set when the business looks closed; it was skipped rather than added. */
  closed?: string | null;
  hasEmail: boolean;
}

interface PendingSearch {
  id: string;
  location: string;
  pending: number;
}

type Phase = "idle" | "searching" | "checking" | "done" | "stopped";

const CONCURRENCY = 3;
const OTHER = "__other";
const LIMITS = Array.from({ length: 10 }, (_, i) => (i + 1) * 5);

async function postJson<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data;
}

/**
 * Runs a search, then checks each found website from the browser, a few at a time.
 * Each check is its own short server request, so no single request outlives Vercel's
 * time limit. Closing the tab pauses the work; "Continue" picks it up again.
 */
export function FindRunner({ niches, unfinished, minScore }: { niches: Niche[]; unfinished: PendingSearch[]; minScore: number }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState<string>();
  const [error, setError] = useState<string>();
  const [searchId, setSearchId] = useState<string>();
  const [total, setTotal] = useState(0);
  const [results, setResults] = useState<Checked[]>([]);
  const [city, setCity] = useState("Austin, TX");
  const stop = useRef(false);

  async function checkAll(ids: string[], id: string) {
    setSearchId(id);
    setTotal(ids.length);
    setResults([]);
    setPhase("checking");
    stop.current = false;
    const queue = [...ids];
    const worker = async () => {
      while (queue.length && !stop.current) {
        const leadId = queue.shift()!;
        try {
          const r = await postJson<Checked>(`/api/admin/leads/${encodeURIComponent(leadId)}/check`);
          setResults((prev) => [...prev, r]);
        } catch (err) {
          setResults((prev) => [...prev, { id: leadId, name: leadId, score: null, state: "error", error: (err as Error).message, hasEmail: false }]);
        }
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    setPhase(stop.current ? "stopped" : "done");
    router.refresh();
  }

  async function onSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(undefined);
    setPhase("searching");
    const location = city === OTHER ? String(form.get("otherCity") ?? "") : city;
    setMessage(`Searching ${location} on Overture Maps. This can take a minute or two…`);
    try {
      const r = await postJson<{ searchId: string; area: string; added: number; skipped: number; pending: string[] }>("/api/admin/searches", {
        niche: form.get("niche"),
        location,
        limit: form.get("limit"),
      });
      setMessage(
        `${r.area}: ${r.added} new ${r.added === 1 ? "business" : "businesses"} found` +
          (r.skipped ? `, ${r.skipped} skipped because they're already in your list` : "") +
          (r.added === 0 ? ". Try another city or business type." : "."),
      );
      if (!r.pending.length) {
        setPhase("done");
        router.refresh();
        return;
      }
      await checkAll(r.pending, r.searchId);
    } catch (err) {
      setError((err as Error).message);
      setPhase("idle");
    }
  }

  async function resume(s: PendingSearch) {
    setError(undefined);
    setMessage(`Continuing ${s.location}…`);
    try {
      const res = await fetch(`/api/admin/pending?search=${encodeURIComponent(s.id)}`);
      if (!res.ok) throw new Error(`Couldn't load the unfinished checks (${res.status})`);
      const { pending } = (await res.json()) as { pending: string[] };
      await checkAll(pending, s.id);
    } catch (err) {
      setError((err as Error).message);
      setPhase("idle");
    }
  }

  const busy = phase === "searching" || phase === "checking";
  const done = results.length;
  const closed = results.filter((r) => r.closed).length;
  const listed = results.filter((r) => r.listed);
  const listedWithEmail = listed.filter((r) => r.hasEmail).length;
  const belowLine = results.filter((r) => r.state === "done" && !r.closed && !r.listed).length;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <form onSubmit={onSearch} className={`${card} flex flex-col gap-4`}>
        <div>
          <label htmlFor="niche" className={label}>
            Type of business
          </label>
          <select id="niche" name="niche" className={input} disabled={busy}>
            {niches.map((n) => (
              <option key={n.id} value={n.id}>
                {n.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="city" className={label}>
            US city
          </label>
          <select id="city" value={city} onChange={(e) => setCity(e.target.value)} className={input} disabled={busy}>
            {Object.entries(US_CITIES).map(([state, cities]) => (
              <optgroup key={state} label={state}>
                {cities.map((c) => {
                  const value = `${c}, ${STATE_CODES[state]}`;
                  return (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  );
                })}
              </optgroup>
            ))}
            <option value={OTHER}>Other city…</option>
          </select>
          {city === OTHER && (
            <input
              name="otherCity"
              required
              autoFocus
              aria-label="City and state"
              placeholder="e.g. Round Rock, TX"
              className={`${input} mt-2`}
              disabled={busy}
            />
          )}
        </div>
        <div>
          <label htmlFor="limit" className={label}>
            How many to check
          </label>
          <select id="limit" name="limit" defaultValue="20" className={input} disabled={busy}>
            {LIMITS.map((n) => (
              <option key={n} value={n}>
                {n} businesses
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className={btn} disabled={busy}>
          {phase === "searching" ? "Searching…" : "Find businesses"}
        </button>
        <p className="text-xs text-neutral-500">
          Only independent businesses with a website are kept; chains are left out. After the search, each website is checked one by one. Keep
          this tab open until it finishes. Only those scoring {minScore} or more go on your leads list, usually a minority, so check
          generously.
        </p>

        {unfinished.length > 0 && !busy && (
          <div className="border-t border-neutral-200 pt-4">
            <p className="text-sm font-medium">Unfinished checks</p>
            <ul className="mt-2 flex flex-col gap-2">
              {unfinished.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 text-sm">
                  <span>
                    {s.location} · {s.pending} left
                  </span>
                  <button type="button" onClick={() => resume(s)} className={btnSecondary}>
                    Continue
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </form>

      <section aria-live="polite" className={card}>
        <h2 className="font-semibold">Progress</h2>
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}
        {message && <p className="mt-3 text-sm text-neutral-600">{message}</p>}
        {phase === "idle" && !message && !error && <p className="mt-3 text-sm text-neutral-500">Start a search to see results here.</p>}

        {(phase === "checking" || phase === "done" || phase === "stopped") && total > 0 && (
          <>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-neutral-100">
              <div className="h-full rounded-full bg-neutral-900 transition-all" style={{ width: `${Math.round((done / total) * 100)}%` }} />
            </div>
            <div className="mt-2 flex items-center justify-between text-sm text-neutral-600">
              <span>
                {done} of {total} checked ·{" "}
                <strong className="font-semibold text-neutral-900">
                  {listed.length} scored {minScore}+
                </strong>
                {listed.length > 0 && ` (${listedWithEmail} with an email)`}
                {belowLine > 0 && ` · ${belowLine} below ${minScore}`}
                {closed > 0 && ` · ${closed} closed`}
              </span>
              {phase === "checking" && (
                <button type="button" onClick={() => (stop.current = true)} className="text-neutral-500 underline hover:text-neutral-900">
                  Pause
                </button>
              )}
            </div>
            <ul className="mt-4 max-h-96 divide-y divide-neutral-100 overflow-y-auto text-sm">
              {[...results].reverse().map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="truncate">{r.name}</span>
                  <span
                    title={r.closed ?? undefined}
                    className={
                      r.state === "error"
                        ? "text-red-700"
                        : r.closed
                          ? "text-amber-700"
                          : r.listed
                            ? "font-medium tabular-nums text-neutral-900"
                            : "tabular-nums text-neutral-400"
                    }
                  >
                    {r.state === "error"
                      ? "check failed"
                      : r.closed
                        ? "skipped · looks closed"
                        : r.listed
                          ? `score ${r.score} · listed${r.hasEmail ? "" : " · no email"}`
                          : `score ${r.score ?? "–"} · not listed`}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}

        {(phase === "done" || phase === "stopped") && (
          <div className="mt-5 flex gap-3">
            <Link href={searchId ? `/admin?search=${searchId}` : "/admin"} className={btn}>
              See leads
            </Link>
            {belowLine > 0 && (
              <Link href={`/admin?view=low${searchId ? `&search=${searchId}` : ""}`} className={btnSecondary}>
                See the {belowLine} below {minScore}
              </Link>
            )}
            {phase === "stopped" && <span className="self-center text-sm text-neutral-500">Paused. Use Continue to finish later.</span>}
          </div>
        )}
      </section>
    </div>
  );
}
