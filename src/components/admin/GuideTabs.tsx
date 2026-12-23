"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** The four parts of Admin > Jersey Guide, in the order the page shows them (DESIGN.md, Revision 27) */
const TABS = [
  { href: "/admin/guide", label: "Prices" },
  { href: "/admin/guide/sizes", label: "Size charts" },
  { href: "/admin/guide/fabrics", label: "Fabrics" },
  { href: "/admin/guide/collars", label: "Collar types" },
];

export function GuideTabs() {
  const pathname = usePathname();

  return (
    <nav aria-label="Jersey Guide sections" className="mt-6 flex gap-1 overflow-x-auto border-b border-line">
      {TABS.map((tab) => {
        const current = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={current ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-medium transition ${
              current ? "border-blue text-cyan" : "border-transparent text-muted hover:text-text"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Shown on every part until supabase/migrations/2026-12-23-jersey-guide.sql has run */
export function GuideSetupAlert() {
  return (
    <p role="alert" className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-800">
      The Jersey Guide isn&apos;t set up in the database yet, so the website shows the built-in guide and nothing here
      can be saved. Run <code>supabase/migrations/2026-12-23-jersey-guide.sql</code> in the Supabase SQL Editor once,
      then refresh this page.
    </p>
  );
}
