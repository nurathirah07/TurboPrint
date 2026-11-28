import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../actions";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin();

  return (
    <div className="min-h-screen lg:flex">
      <aside className="border-b border-line bg-panel/60 p-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:flex-col lg:border-b-0 lg:border-r lg:p-5">
        <div className="mb-4 flex items-center justify-between lg:mb-8 lg:block">
          <Link href="/admin" className="font-display text-base font-bold tracking-[0.18em] uppercase">
            TurboPrint
          </Link>
          <p className="text-[11px] tracking-[0.25em] text-cyan uppercase lg:mt-1">Admin</p>
        </div>

        <AdminNav />

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4 lg:mt-auto lg:block">
          <p className="truncate text-xs text-muted" title={user.email}>{user.email}</p>
          <div className="flex gap-3 lg:mt-3">
            <Link href="/" target="_blank" className="text-xs font-medium text-cyan hover:underline">
              View website ↗
            </Link>
            <form action={logout}>
              <button type="submit" className="text-xs font-medium text-muted hover:text-text">Sign out</button>
            </form>
          </div>
        </div>
      </aside>

      <main className="flex-1 p-5 sm:p-8">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
