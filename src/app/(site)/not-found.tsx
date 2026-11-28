import { FlowLink } from "@/components/site/FlowLink";
import { PageTransition } from "@/components/site/PageTransition";
import { getDictionary } from "@/lib/i18n/server";

/**
 * A removed design or a mistyped address (DESIGN.md, Revision 16). It shows inside the website, so
 * the header, footer and WhatsApp button stay and the visitor is never stuck, and it offers the
 * two ways on: the catalogue first, then the home page.
 */
export default async function NotFound() {
  const t = await getDictionary();
  return (
    <PageTransition>
      <div className="mx-auto flex min-h-[60vh] max-w-[1440px] flex-col justify-center px-5 pt-16 pb-16 md:px-8 lg:pt-24 xl:px-12">
        <p className="text-sm font-semibold text-fg-subtle">{t.notFound.code}</p>
        <h1 className="text-display enter-rise mt-4">{t.notFound.title}</h1>
        <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-fg-muted">{t.notFound.text}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <FlowLink href="/catalogue" className="btn btn-primary">
            {t.notFound.browse}
          </FlowLink>
          <FlowLink href="/" className="btn btn-secondary">
            {t.notFound.home}
          </FlowLink>
        </div>
      </div>
    </PageTransition>
  );
}
