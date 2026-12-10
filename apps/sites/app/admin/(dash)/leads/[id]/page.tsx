import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb, getLead, getSettings, isListed } from "@pixel-awning/shared/db";
import type { LeadStatus } from "@pixel-awning/shared/schema";
import { MIN_LEAD_SCORE } from "@pixel-awning/shared/score";
import { buildDraft, gmailComposeUrl } from "@pixel-awning/pipeline/outreach";
import { rescoreIfOutdated } from "@pixel-awning/pipeline/process";
import { CopyButton, CopyEditor, RecheckButton } from "@/components/admin/LeadTools";
import { btn, btnSecondary, card, ScoreBadge, STATUS_LABEL, StatusBadge } from "@/components/admin/ui";
import { demoPath, siteOrigin } from "@/lib/data";
import { setStatusAction } from "../../../actions";

type Props = { params: Promise<{ id: string }> };

const NEXT_STATUSES: LeadStatus[] = ["contacted", "replied", "won", "lost", "skipped", "suppressed", "new"];

export default async function LeadPage({ params }: Props) {
  const id = decodeURIComponent((await params).id);
  const sql = await getDb();
  await rescoreIfOutdated(sql);
  const [record, settings, origin] = await Promise.all([getLead(sql, id), getSettings(sql), siteOrigin()]);
  if (!record) notFound();
  const { lead, signals } = record;
  const previewUrl = `${origin}${demoPath(record.slug)}`;
  const draft = record.site ? buildDraft(record, settings, previewUrl) : undefined;
  const canEmail = record.status !== "suppressed" && draft && !draft.missing.length;

  return (
    <div>
      <Link href="/admin" className="text-sm text-neutral-500 hover:text-neutral-900">
        ← All leads
      </Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{lead.name}</h1>
            <StatusBadge status={record.status} />
          </div>
          <p className="mt-1 text-neutral-600">
            {lead.category} · {lead.address.street}, {lead.address.city}, {lead.address.region}
            {lead.phone ? ` · ${lead.phone}` : ""}
          </p>
          {lead.website && (
            <a href={lead.website} target="_blank" rel="noopener noreferrer" className="text-sm text-neutral-500 underline hover:text-neutral-900">
              {lead.website}
            </a>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {record.site && (
            <a href={demoPath(record.slug)} target="_blank" rel="noopener noreferrer" className={btn}>
              Open demo ↗
            </a>
          )}
          <RecheckButton id={lead.id} />
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="flex flex-col gap-6">
          <section className={card}>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">What’s wrong with their website</h2>
              <ScoreBadge score={record.score} />
            </div>
            {record.checkState === "pending" && <p className="mt-3 text-sm text-neutral-500">Not checked yet. Use “Re-check website”.</p>}
            {record.checkState === "error" && <p className="mt-3 text-sm text-red-700">The check failed: {record.checkError}</p>}
            {record.checkState === "done" && signals?.closed && (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                This business looks closed ({signals.closed}), so it was skipped and no demo was built.
              </p>
            )}
            {record.checkState === "done" && !signals?.closed && (
              <>
                {record.scoreReasons.length ? (
                  <ul className="mt-3 flex flex-col gap-2 text-sm">
                    {record.scoreReasons.map((r) => (
                      <li key={r.reason} className={`flex gap-3 ${r.bonus ? "text-neutral-500" : ""}`}>
                        <span className="w-9 shrink-0 text-right tabular-nums text-neutral-400">{r.bonus ? "★" : `+${r.points}`}</span>
                        <span>
                          {r.reason}
                          {r.bonus && " (not counted in the score)"}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-neutral-600">No problems found. This business probably doesn’t need you.</p>
                )}
                {record.scoreReasons.length > 0 && !isListed(record.score) && record.status === "new" && (
                  <p className="mt-3 rounded-lg bg-neutral-50 p-3 text-sm text-neutral-600">
                    Scores under {MIN_LEAD_SCORE} aren’t listed: this website doesn’t need much work, so it’s a weaker lead.
                  </p>
                )}
                {signals?.blocked && (
                  <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                    Their site blocks automated visits, so only Google’s speed test was used. Look at it yourself before emailing.
                  </p>
                )}
              </>
            )}
          </section>

          <section className={card}>
            <h2 className="font-semibold">Email draft</h2>
            <p className="mt-1 text-sm text-neutral-500">Nothing is sent from here. You review it and press Send yourself.</p>
            {!draft ? (
              <p className="mt-3 text-sm text-neutral-500">Available once the website has been checked.</p>
            ) : (
              <>
                {record.status === "suppressed" && (
                  <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">This business asked not to be contacted.</p>
                )}
                {draft.missing.length > 0 && (
                  <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                    Missing: {draft.missing.join(", ")}.{" "}
                    {draft.missing.some((m) => m.startsWith("your")) && (
                      <Link href="/admin/settings" className="underline">
                        Add in Settings
                      </Link>
                    )}
                    {draft.missing.some((m) => m.startsWith("a recent check")) && " Use “Re-check website” at the top."}
                  </p>
                )}
                {draft.issues.length > 0 && (
                  <p className="mt-3 text-xs text-neutral-500">
                    Mentions the {draft.issues.length === 1 ? "problem" : `${draft.issues.length} most serious problems`} found when the site was checked
                    {signals?.checkedAt && ` on ${new Date(signals.checkedAt).toLocaleDateString("en-US", { dateStyle: "medium" })}`}. Open their site
                    to confirm before sending.
                  </p>
                )}
                <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                  <dt className="text-neutral-500">To</dt>
                  <dd>{draft.to ?? "—"}</dd>
                  <dt className="text-neutral-500">Subject</dt>
                  <dd>{draft.subject}</dd>
                </dl>
                <pre className="mt-3 max-h-96 overflow-y-auto whitespace-pre-wrap rounded-lg bg-neutral-50 p-4 font-sans text-sm leading-relaxed text-neutral-800">
                  {draft.body}
                </pre>
                <p className={`mt-2 text-xs ${draft.words > 160 ? "text-amber-700" : "text-neutral-400"}`}>{draft.words} words</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {canEmail ? (
                    <a href={gmailComposeUrl(draft)} target="_blank" rel="noopener noreferrer" className={btn}>
                      Open in Gmail ↗
                    </a>
                  ) : (
                    <span className={`${btn} pointer-events-none opacity-40`}>Open in Gmail</span>
                  )}
                  <CopyButton text={draft.subject}>Copy subject</CopyButton>
                  <CopyButton text={draft.body}>Copy email</CopyButton>
                </div>
                <p className="mt-3 text-xs text-neutral-500">After you send it, mark the lead as Contacted below.</p>
              </>
            )}
          </section>

          <section className={card}>
            <h2 className="font-semibold">Status</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {NEXT_STATUSES.filter((s) => s !== record.status).map((s) => (
                <form key={s} action={setStatusAction}>
                  <input type="hidden" name="id" value={lead.id} />
                  <input type="hidden" name="status" value={s} />
                  <button type="submit" className={s === "suppressed" ? `${btnSecondary} !text-red-700` : btnSecondary}>
                    {s === "new" ? "Back to New" : STATUS_LABEL[s]}
                  </button>
                </form>
              ))}
            </div>
            <p className="mt-3 text-xs text-neutral-500">“Do not contact” also blocks their email and website from future searches.</p>
          </section>
        </div>

        <section className={card}>
          <h2 className="font-semibold">Edit the demo</h2>
          <p className="mt-1 text-sm text-neutral-500">Name, address, phone and hours come from real data and can’t be edited here.</p>
          <div className="mt-4">
            {record.site ? (
              <CopyEditor id={lead.id} site={record.site} copy={record.copy} />
            ) : (
              <p className="text-sm text-neutral-500">The demo is built when the website is checked.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
