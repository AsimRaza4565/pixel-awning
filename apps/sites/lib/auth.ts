import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const SESSION_COOKIE = "pa_admin";

const enc = new TextEncoder();

/** Without ADMIN_PASSWORD the dashboard is open, but only on your own machine. */
export function authDisabled(): boolean {
  return !process.env.ADMIN_PASSWORD && process.env.NODE_ENV === "development";
}

/** The cookie value a logged-in browser holds: an HMAC of the password, never the password. */
export async function sessionToken(): Promise<string | null> {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null;
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(`${password}|${process.env.SESSION_SECRET ?? ""}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode("pixel-awning-admin-v1"));
  return Buffer.from(sig).toString("hex");
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function isValidSession(value: string | undefined): Promise<boolean> {
  if (authDisabled()) return true;
  const expected = await sessionToken();
  return Boolean(expected && value && safeEqual(value, expected));
}

/** For pages and server actions: send visitors without a session to the login page. */
export async function requireAdmin(): Promise<void> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await isValidSession(value))) redirect("/admin/login");
}

/** For API routes: true if the request carries a valid session. */
export async function isAdminRequest(): Promise<boolean> {
  return isValidSession((await cookies()).get(SESSION_COOKIE)?.value);
}
