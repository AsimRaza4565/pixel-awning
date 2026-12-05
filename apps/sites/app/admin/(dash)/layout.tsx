import type { Metadata } from "next";
import Link from "next/link";
import { getDb, getSettings } from "@pixel-awning/shared/db";
import { authDisabled, requireAdmin } from "@/lib/auth";
import { logout } from "../actions";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const NAV = [
  { href: "/admin", label: "Leads" },
  { href: "/admin/find", label: "Find businesses" },
  { href: "/admin/settings", label: "Settings" },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const settings = await getSettings(await getDb());
  return (
    <div className="min-h-screen bg-neutral-50 font-sans text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-5 py-3">
          <Link href="/admin" className="font-semibold">
            {settings.studioName}
          </Link>
          <nav aria-label="Dashboard" className="flex flex-wrap gap-1 text-sm">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-md px-3 py-1.5 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900">
                {n.label}
              </Link>
            ))}
          </nav>
          {!authDisabled() && (
            <form action={logout} className="ml-auto">
              <button type="submit" className="text-sm text-neutral-500 hover:text-neutral-900">
                Log out
              </button>
            </form>
          )}
        </div>
      </header>
      {authDisabled() && (
        <p className="bg-amber-50 px-5 py-2 text-center text-xs text-amber-800">
          Running locally without a password. On Vercel, set ADMIN_PASSWORD to protect the dashboard.
        </p>
      )}
      <main className="mx-auto max-w-6xl px-5 py-8">{children}</main>
    </div>
  );
}
