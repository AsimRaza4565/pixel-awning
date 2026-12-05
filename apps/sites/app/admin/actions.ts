"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb, getLead, saveSettings, setStatus, suppress } from "@pixel-awning/shared/db";
import { CopyOverrideSchema, LeadStatusSchema, SettingsSchema, THEME_IDS } from "@pixel-awning/shared/schema";
import { updateCopy } from "@pixel-awning/pipeline/process";
import { loadSampleData } from "@pixel-awning/pipeline/sample";
import { requireAdmin, safeEqual, SESSION_COOKIE, sessionToken } from "@/lib/auth";

export interface FormState {
  ok?: boolean;
  error?: string;
}

// ─── Login ────────────────────────────────────────────────────────────────

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return { error: "ADMIN_PASSWORD isn't set on the server yet." };
  const given = String(form.get("password") ?? "");
  // A short pause slows down password guessing.
  await new Promise((r) => setTimeout(r, 400));
  if (!safeEqual(given, password)) return { error: "Wrong password." };
  (await cookies()).set(SESSION_COOKIE, (await sessionToken())!, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/admin");
}

export async function logout(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

// ─── Settings ─────────────────────────────────────────────────────────────

export async function saveSettingsAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = SettingsSchema.safeParse(Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v).trim()])));
  if (!parsed.success) return { error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  await saveSettings(await getDb(), parsed.data);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

// ─── Leads ────────────────────────────────────────────────────────────────

export async function setStatusAction(form: FormData): Promise<void> {
  await requireAdmin();
  const id = String(form.get("id"));
  const status = LeadStatusSchema.parse(form.get("status"));
  const sql = await getDb();
  const record = await getLead(sql, id);
  if (!record) return;
  await setStatus(sql, id, status);
  if (status === "suppressed") {
    const email = record.lead.email ?? record.enrichment?.emails[0];
    if (email) await suppress(sql, email, "asked not to be contacted");
    if (record.lead.website) await suppress(sql, new URL(record.lead.website).hostname.replace(/^www\./, ""), "asked not to be contacted");
  }
  revalidatePath("/admin", "layout");
}

const field = (form: FormData, key: string) => {
  const v = String(form.get(key) ?? "").trim();
  return v || undefined;
};

/** Menu items, one per line: "Name" or "Name — description". */
function parseMenu(text: string | undefined) {
  if (!text) return undefined;
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 12)
    .map((line) => {
      const [name, ...rest] = line.split(/\s+[—–-]\s+/);
      const description = rest.join(" - ").trim();
      return description ? { name: name!.trim(), description } : { name: name!.trim() };
    });
}

export async function saveCopyAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(form.get("id"));
  if (form.get("reset") === "1") {
    await updateCopy(await getDb(), id, {});
    revalidatePath(`/admin/leads/${id}`);
    return { ok: true };
  }
  const theme = field(form, "theme");
  const candidate = {
    theme: theme && (THEME_IDS as readonly string[]).includes(theme) ? theme : undefined,
    tagline: field(form, "tagline"),
    heroHeadline: field(form, "heroHeadline"),
    heroSubtext: field(form, "heroSubtext"),
    aboutTitle: field(form, "aboutTitle"),
    about: field(form, "about"),
    servicesTitle: field(form, "servicesTitle"),
    services: parseMenu(field(form, "services")),
  };
  const clean = Object.fromEntries(Object.entries(candidate).filter(([, v]) => v !== undefined));
  const parsed = CopyOverrideSchema.safeParse(clean);
  if (!parsed.success) {
    return { error: parsed.error.issues.map((i) => `${i.path.join(".") || "copy"}: ${i.message}`).join("; ") };
  }
  try {
    await updateCopy(await getDb(), id, parsed.data);
  } catch (err) {
    return { error: (err as Error).message };
  }
  revalidatePath(`/admin/leads/${id}`);
  return { ok: true };
}

export async function loadSampleAction(): Promise<void> {
  await requireAdmin();
  await loadSampleData(await getDb());
  revalidatePath("/admin", "layout");
}
