import type { LeadRecord } from "@pixel-awning/shared/db";
import type { Settings } from "@pixel-awning/shared/schema";

export interface EmailDraft {
  to?: string;
  subject: string;
  body: string;
  words: number;
  /** Settings the owner still has to fill in before this can be sent. */
  missing: string[];
}

function joinReasons(reasons: string[]): string {
  if (reasons.length === 1) return reasons[0]!;
  return `${reasons[0]}, and that the ${reasons[1]}`;
}

/**
 * A short, specific, honest cold email. It quotes at most two real problems found on
 * the site, links the demo, states the price, and always ends with the sender's
 * identity, postal address and an opt-out line (CAN-SPAM).
 */
export function buildDraft(record: LeadRecord, settings: Settings, previewUrl: string): EmailDraft {
  const { lead } = record;
  const name = lead.name;
  const to = lead.email ?? record.enrichment?.emails[0];

  const issues = record.scoreReasons
    .filter((r) => !r.bonus)
    .sort((a, b) => b.points - a.points)
    .slice(0, 2)
    .map((r) => r.reason);

  const observation = issues.length
    ? `I came across ${name} and noticed your ${joinReasons(issues)}.`
    : `I came across ${name} and had an idea for your website.`;

  const price = settings.priceMonthly
    ? `${settings.priceOneTime} one-time, plus ${settings.priceMonthly} for hosting`
    : `a one-time ${settings.priceOneTime}`;

  const signature = [settings.senderName, settings.studioName, settings.senderAddress].filter(Boolean).join("\n");

  const body = [
    `Hi ${name} team,`,
    observation,
    `So I made a free concept of what a fresh, phone-friendly site could look like for you:\n${previewUrl}`,
    `If you like it, I can make it your real website for ${price}. Happy to walk you through it on a quick Google Meet or Zoom call.`,
    "Want me to make it live?",
    signature,
    "Not interested? Reply \"no\" and I won't contact you again.",
  ].join("\n\n");

  const missing = [
    !settings.senderName && "your name",
    !settings.senderAddress && "your postal address",
    !to && "an email address for this business",
  ].filter((m): m is string => Boolean(m));

  return {
    to,
    subject: `A website idea for ${name}`,
    body,
    words: body.split(/\s+/).filter(Boolean).length,
    missing,
  };
}

/** Opens a pre-filled Gmail compose window. Nothing is sent until the owner presses Send. */
export function gmailComposeUrl(draft: EmailDraft): string {
  const params = new URLSearchParams({ view: "cm", fs: "1", su: draft.subject, body: draft.body });
  if (draft.to) params.set("to", draft.to);
  return `https://mail.google.com/mail/?${params.toString()}`;
}
