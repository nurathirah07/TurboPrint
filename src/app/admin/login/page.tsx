"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "../actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <div className="relative grid min-h-screen place-items-center px-5">
      <div className="bg-grid absolute inset-0" />
      <div className="absolute left-1/2 top-1/3 h-80 w-80 -translate-x-1/2 rounded-full bg-blue/20 blur-[100px]" />

      <form action={action} className="relative w-full max-w-sm rounded-2xl border border-line bg-panel/90 p-8 backdrop-blur">
        <p className="font-display text-[11px] tracking-[0.35em] text-cyan uppercase">TurboPrint</p>
        <h1 className="mt-2 font-display text-2xl font-black tracking-wide uppercase">Admin login</h1>

        <div className="mt-8 space-y-4">
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" required className="input" />
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
          </div>
        </div>

        {state?.error && (
          <p role="alert" className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="cut mt-6 w-full bg-blue py-3 font-semibold text-white transition hover:bg-cyan hover:text-ink disabled:opacity-60"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>

        <Link href="/" className="mt-5 block text-center text-sm text-muted hover:text-text">
          ← Back to website
        </Link>
      </form>
    </div>
  );
}
