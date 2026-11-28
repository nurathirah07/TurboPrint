import { FloatingWhatsApp } from "@/components/site/FloatingWhatsApp";
import { Footer } from "@/components/site/Footer";
import { Navbar } from "@/components/site/Navbar";
import { topLevel } from "@/lib/categories";
import { getSettings, getStockedCategories } from "@/lib/data";
import { I18nProvider } from "@/lib/i18n/client";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { orderMessage, whatsappLink } from "@/lib/utils";

// Always show the latest products the owner added (and each visitor's own language)
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  // Only categories with designs showing: an empty one would be a link to nothing (DESIGN.md, Revision 25)
  const [settings, categories, locale, t] = await Promise.all([getSettings(), getStockedCategories(), getLocale(), getDictionary()]);
  // The WhatsApp message stays in the owner's Malay template whatever the page language
  const waLink = whatsappLink(settings.whatsapp_number, orderMessage(settings.whatsapp_message ?? `Hi ${settings.brand_name}! Saya nak bertanya berkenaan produk anda.`));

  return (
    <I18nProvider locale={locale}>
      {/* Keyboard and screen reader users can jump past the menu (globals.css, .skip-link) */}
      <a href="#main" className="skip-link">
        {t.nav.skipToContent}
      </a>
      <Navbar brandName={settings.brand_name} waLink={waLink} />
      {/* tabIndex -1: the skip link moves focus here, without a ring round the whole page */}
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      {/* Top-level categories only: sub-categories (e.g. the jersey series) live inside the catalogue */}
      <Footer settings={settings} waLink={waLink} categories={topLevel(categories)} />
      {waLink && <FloatingWhatsApp href={waLink} />}
    </I18nProvider>
  );
}
