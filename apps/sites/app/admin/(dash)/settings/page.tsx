import { getDb, getSettings } from "@pixel-awning/shared/db";
import { SettingsForm } from "@/components/admin/LeadTools";
import { card } from "@/components/admin/ui";
import { loadSampleAction } from "../../actions";

export default async function SettingsPage() {
  const settings = await getSettings(await getDb());
  const checks = [
    { label: "Database", ok: true, text: process.env.DATABASE_URL || process.env.POSTGRES_URL ? "Neon Postgres" : "Local (PGlite)" },
    { label: "Dashboard password", ok: Boolean(process.env.ADMIN_PASSWORD), text: process.env.ADMIN_PASSWORD ? "Set" : "Not set" },
    {
      label: "PageSpeed API key",
      ok: Boolean(process.env.PAGESPEED_API_KEY),
      text: process.env.PAGESPEED_API_KEY ? "Set" : "Not set (optional: without it Google may limit speed checks)",
    },
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <section className={card}>
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="mt-1 text-sm text-neutral-500">Used in your demos and email drafts.</p>
        <div className="mt-6">
          <SettingsForm values={settings} />
        </div>
      </section>
      <div className="flex flex-col gap-6">
        <section className={card}>
          <h2 className="font-semibold">System</h2>
          <dl className="mt-3 flex flex-col gap-2 text-sm">
            {checks.map((c) => (
              <div key={c.label} className="flex justify-between gap-4">
                <dt className="text-neutral-500">{c.label}</dt>
                <dd className={c.ok ? "text-neutral-800" : "text-amber-700"}>{c.text}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className={card}>
          <h2 className="font-semibold">Sample data</h2>
          <p className="mt-1 text-sm text-neutral-500">Adds eight fictional restaurants, to see how demos look.</p>
          <form action={loadSampleAction} className="mt-3">
            <button type="submit" className="text-sm font-medium underline">
              Load sample restaurants
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
