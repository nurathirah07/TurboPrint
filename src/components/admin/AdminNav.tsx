"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/guide", label: "Jersey Guide" },
  { href: "/admin/feedback", label: "Feedback" },
  { href: "/admin/photos", label: "Team photos" },
  { href: "/admin/faqs", label: "FAQs" },
  { href: "/admin/settings", label: "Settings" },
];

export function AdminNav() {
  const pathname = usePathname();
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={`whitespace-nowrap rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
            active(l.href) ? "bg-blue/15 text-cyan" : "text-muted hover:bg-panel-2 hover:text-text"
          }`}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
