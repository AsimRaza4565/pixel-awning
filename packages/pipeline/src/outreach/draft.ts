import { websiteHost, type LeadRecord } from "@pixel-awning/shared/db";
import type { Settings } from "@pixel-awning/shared/schema";

export interface EmailDraft {
  to?: string;
  subject: string;
  body: string;
  words: number;
  /** The problems found on their site that the email mentions, most serious first. */
  issues: string[];
  /** What's still needed before this can be sent. */
  missing: string[];
}

/** At most this many problems are listed, so the email stays short. */
export const MAX_ISSUES = 3;

/** A check older than this may no longer match the site; re-check before emailing. */
export const STALE_CHECK_DAYS = 30;

/** "website isn't set up for phones" → "Your website isn't set up for phones" */
const yours = (reason: string) => `Your ${reason}`;

/** True when the website check is too old to quote without re-checking. */
export function checkIsStale(record: LeadRecord, now = new Date()): boolean {
  const at = record.signals?.checkedAt ? Date.parse(record.signals.checkedAt) : NaN;
  return !Number.isFinite(at) || now.getTime() - at > STALE_CHECK_DAYS * 86_400_000;
}

/**
 * A short, specific, honest cold email. It names the problems actually found on their
 * site (the score's reasons, never the "well reviewed" note), most serious first, links
 * the demo, states the price, and always ends with the sender's identity, postal address
 * and an opt-out line (CAN-SPAM). With no problem found, it isn't ready to send: a vague
 * email is worse than none.
 */
export function buildDraft(record: LeadRecord, settings: Settings, previewUrl: string, now = new Date()): EmailDraft {
  const { lead } = record;
  const name = lead.name;
  const to = lead.email ?? record.enrichment?.emails[0];
  const host = websiteHost(record.signals?.finalUrl ?? lead.website);
  const site = host ? `your website (${host})` : "your website";

  const issues = record.scoreReasons
    .filter((r) => !r.bonus && r.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, MAX_ISSUES)
    .map((r) => r.reason);

  const observation =
    issues.length === 0
      ? `I came across ${name} and took a look at ${site}.`
      : issues.length === 1
        ? `I came across ${name} and took a look at ${site}. One thing stood out: ${lowerFirst(yours(issues[0]!))}.`
        : `I came across ${name} and took a look at ${site}. A few things stood out:\n${issues.map((i) => `- ${yours(i)}`).join("\n")}`;

  const price = settings.priceMonthly
    ? `${settings.priceOneTime} one-time, plus ${settings.priceMonthly} for hosting`
    : `a one-time ${settings.priceOneTime}`;

  const signature = [settings.senderName, settings.studioName, settings.senderAddress].filter(Boolean).join("\n");

  const body = [
    `Hi ${name} team,`,
    observation,
    `So I made a free concept of a fresh, phone-friendly site that fixes ${issues.length === 1 ? "that" : "these"}:\n${previewUrl}`,
    `If you like it, I can make it your real website for ${price}. Happy to walk you through it on a quick Google Meet or Zoom call.`,
    "Want me to make it live?",
    signature,
    "Not interested? Reply \"no\" and I won't contact you again.",
  ].join("\n\n");

  const missing = [
    !settings.senderName && "your name",
    !settings.senderAddress && "your postal address",
    !to && "an email address for this business",
    !issues.length && "a real problem found on their website to mention",
    issues.length > 0 && checkIsStale(record, now) && `a recent check (this one is over ${STALE_CHECK_DAYS} days old: re-check the website)`,
  ].filter((m): m is string => Boolean(m));

  return {
    to,
    subject: `A website idea for ${name}`,
    body,
    words: body.split(/\s+/).filter(Boolean).length,
    issues,
    missing,
  };
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Opens a pre-filled Gmail compose window. Nothing is sent until the owner presses Send. */
export function gmailComposeUrl(draft: EmailDraft): string {
  const params = new URLSearchParams({ view: "cm", fs: "1", su: draft.subject, body: draft.body });
  if (draft.to) params.set("to", draft.to);
  return `https://mail.google.com/mail/?${params.toString()}`;
}
