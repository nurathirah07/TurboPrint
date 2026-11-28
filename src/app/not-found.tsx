import Link from "next/link";
import { getDictionary } from "@/lib/i18n/server";

/**
 * The fallback outside the public website (a missing Admin page, for example). The website's own
 * not-found page is app/(site)/not-found.tsx, inside the header and footer (DESIGN.md, Revision 16).
 * Plain links and no client code here: Next sends this file with every route.
 */
export default async function NotFound() {
  const t = await getDictionary();
  return (
    <div className="mx-auto flex min-h-screen max-w-[1440px] flex-col justify-center px-5 py-16 md:px-8 xl:px-12">
      <p className="text-sm font-semibold text-fg-subtle">{t.notFound.code}</p>
      <h1 className="text-display mt-4">{t.notFound.title}</h1>
      <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-fg-muted">{t.notFound.text}</p>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/catalogue" className="btn btn-primary">
          {t.notFound.browse}
        </Link>
        <Link href="/" className="btn btn-secondary">
          {t.notFound.home}
        </Link>
      </div>
    </div>
  );
}
