"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import type { CopyOverride, SiteConfig } from "@pixel-awning/shared/schema";
import { saveCopyAction, saveSettingsAction, type FormState } from "@/app/admin/actions";
import { btn, btnSecondary, input, label } from "./ui";

export function CopyButton({ text, children }: { text: string; children: React.ReactNode }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={btnSecondary}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? "Copied" : children}
    </button>
  );
}

export function RecheckButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        disabled={busy}
        className={btnSecondary}
        onClick={async () => {
          setBusy(true);
          setError(undefined);
          const res = await fetch(`/api/admin/leads/${encodeURIComponent(id)}/check`, { method: "POST" });
          if (!res.ok) setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Check failed");
          setBusy(false);
          router.refresh();
        }}
      >
        {busy ? "Checking website… (up to a minute)" : "Re-check website"}
      </button>
      {error && <span className="text-sm text-red-700">{error}</span>}
    </span>
  );
}

const THEMES = [
  { id: "warm-local", label: "Warm local (cafés, bakeries, family restaurants)" },
  { id: "bold-diner", label: "Bold diner (barbecue, pizza, tacos, burgers)" },
  { id: "elegant-bistro", label: "Elegant bistro (bistros, wine bars, ramen)" },
];

function Field({ name, title, value, max, rows, hint }: { name: string; title: string; value: string; max: number; rows?: number; hint?: string }) {
  const [v, setV] = useState(value);
  const id = `copy-${name}`;
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className={label}>
          {title}
        </label>
        <span className={`text-xs tabular-nums ${v.length > max ? "text-red-700" : "text-neutral-400"}`}>
          {v.length}/{max}
        </span>
      </div>
      {rows ? (
        <textarea id={id} name={name} rows={rows} value={v} onChange={(e) => setV(e.target.value)} className={input} />
      ) : (
        <input id={id} name={name} value={v} onChange={(e) => setV(e.target.value)} className={input} />
      )}
      {hint && <p className="mt-1 text-xs text-neutral-500">{hint}</p>}
    </div>
  );
}

/** Edit a demo's wording, menu and theme. Facts (name, address, hours, phone) stay as found. */
export function CopyEditor({ id, site, copy }: { id: string; site: SiteConfig; copy?: CopyOverride }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCopyAction, {});
  const menu = site.services.map((s) => (s.description ? `${s.name} — ${s.description}` : s.name)).join("\n");
  return (
    <form action={action} className="flex flex-col gap-4" key={site.generatedAt}>
      <input type="hidden" name="id" value={id} />
      <div>
        <label htmlFor="copy-theme" className={label}>
          Theme
        </label>
        <select id="copy-theme" name="theme" defaultValue={site.theme} className={input}>
          {THEMES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <Field name="tagline" title="Tagline" value={site.tagline} max={80} />
      <Field name="heroHeadline" title="Headline" value={site.heroHeadline} max={70} />
      <Field name="heroSubtext" title="Text under the headline" value={site.heroSubtext} max={180} rows={2} />
      <Field name="aboutTitle" title="About title" value={site.aboutTitle} max={40} />
      <Field name="about" title="About text" value={site.about} max={700} rows={4} hint="Only write what's true about the business." />
      <Field name="servicesTitle" title="Menu title" value={site.servicesTitle} max={40} />
      <Field
        name="services"
        title="Menu items"
        value={menu}
        max={2000}
        rows={6}
        hint='One per line. Add a description after a dash: "Burnt ends — Brisket point, smoked and sauced". Copy them from their real menu.'
      />
      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {state.error}
        </p>
      )}
      {state.ok && <p className="text-sm text-green-700">Saved. The demo is updated.</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" className={btn} disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        {copy && (
          <button type="submit" name="reset" value="1" className={btnSecondary} disabled={pending}>
            Reset to original
          </button>
        )}
      </div>
    </form>
  );
}

export function SettingsForm({ values }: { values: Record<string, string> }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSettingsAction, {});
  const f = (name: string, title: string, hint?: string, placeholder?: string) => (
    <div>
      <label htmlFor={`s-${name}`} className={label}>
        {title}
      </label>
      <input id={`s-${name}`} name={name} defaultValue={values[name] ?? ""} placeholder={placeholder} className={input} />
      {hint && <p className="mt-1 text-xs text-neutral-500">{hint}</p>}
    </div>
  );
  return (
    <form action={action} className="flex flex-col gap-4">
      {f("studioName", "Studio name", "Shown on every demo and in your emails.")}
      {f("senderName", "Your name", "Signs your emails.")}
      {f("senderEmail", "Your email", "The address you'll send from.")}
      {f("senderAddress", "Postal address", "US law (CAN-SPAM) requires a real postal address in every marketing email.")}
      <div className="grid gap-4 sm:grid-cols-2">
        {f("priceOneTime", "One-time price", undefined, "$149")}
        {f("priceMonthly", "Monthly hosting (optional)", "Leave empty to not mention it.", "$15/mo")}
      </div>
      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {state.error}
        </p>
      )}
      {state.ok && <p className="text-sm text-green-700">Saved.</p>}
      <div>
        <button type="submit" className={btn} disabled={pending}>
          {pending ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}
