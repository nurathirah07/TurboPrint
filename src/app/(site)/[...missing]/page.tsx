import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).meta.pageNotFound };
}

/**
 * Any address the website doesn't have shows the website's own not-found page (../not-found.tsx),
 * inside the header and footer, with a 404 status (DESIGN.md, Revision 16). Every real page, and
 * /admin, still wins over this catch-all.
 */
export default function MissingPage() {
  notFound();
}
