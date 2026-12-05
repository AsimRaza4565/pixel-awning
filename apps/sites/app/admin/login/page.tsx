"use client";

import { useActionState } from "react";
import { btn, input, label } from "@/components/admin/ui";
import { login, type FormState } from "../actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  return (
    <main className="grid min-h-screen place-items-center bg-neutral-50 px-4 font-sans">
      <form action={action} className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-neutral-900">Dashboard</h1>
        <p className="mt-1 text-sm text-neutral-500">Enter your password to continue.</p>
        <div className="mt-6">
          <label htmlFor="password" className={label}>
            Password
          </label>
          <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus className={input} />
        </div>
        {state.error && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {state.error}
          </p>
        )}
        <button type="submit" disabled={pending} className={`${btn} mt-6 w-full`}>
          {pending ? "Checking…" : "Log in"}
        </button>
      </form>
    </main>
  );
}
