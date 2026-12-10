import type { LeadStatus } from "@pixel-awning/shared/schema";
import { MIN_LEAD_SCORE } from "@pixel-awning/shared/score";

export const btn =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50";
export const btnSecondary =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50";
export const input =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10";
export const label = "mb-1.5 block text-sm font-medium text-neutral-700";
export const card = "rounded-xl border border-neutral-200 bg-white p-5 shadow-sm";

export function ScoreBadge({ score }: { score?: number }) {
  if (score === undefined) return <span className="inline-block w-10 text-center text-sm text-neutral-400">–</span>;
  // Grey below the listing line: the site doesn't need much work.
  const tone = score >= 70 ? "bg-red-100 text-red-800" : score >= MIN_LEAD_SCORE ? "bg-amber-100 text-amber-800" : "bg-neutral-100 text-neutral-500";
  return (
    <span
      className={`inline-block w-10 rounded-md py-0.5 text-center text-sm font-semibold tabular-nums ${tone}`}
      title={`How much this business needs a new website (0–100). Listed from ${MIN_LEAD_SCORE}.`}
    >
      {score}
    </span>
  );
}

const STATUS_TONE: Record<LeadStatus, string> = {
  new: "bg-blue-50 text-blue-700",
  contacted: "bg-violet-50 text-violet-700",
  replied: "bg-amber-50 text-amber-800",
  won: "bg-green-50 text-green-700",
  lost: "bg-neutral-100 text-neutral-600",
  skipped: "bg-neutral-100 text-neutral-500",
  suppressed: "bg-red-50 text-red-700",
};

export const STATUS_LABEL: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  replied: "Replied",
  won: "Won",
  lost: "Lost",
  skipped: "Skipped",
  suppressed: "Do not contact",
};

export function StatusBadge({ status }: { status: LeadStatus }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}
