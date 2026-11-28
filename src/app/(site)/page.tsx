import type { Metadata } from "next";
import { HomeView } from "@/components/site/HomeView";
import { PageTransition } from "@/components/site/PageTransition";
import { MAPS_URL, POSTAL_ADDRESS } from "@/lib/business";
import { getFaqs, getMedia, getSettings, getShowcase, getTestimonials } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/server";
import { SHARE_IMAGE, SITE_URL } from "@/lib/site";
import { normalizePhone } from "@/lib/utils";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  // The moving row needs at most 8 designs, so only those are read (not the whole catalogue)
  const [settings, showcase, quotes, feedback, faqs, t] = await Promise.all([
    getSettings(),
    getShowcase(),
    getTestimonials(),
    getMedia("feedback"),
    getFaqs(),
    getDictionary(),
  ]);
  // The business, as search engines read it (schema.org LocalBusiness; DESIGN.md, Revision 25)
  const phone = normalizePhone(settings.whatsapp_number);
  const business = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: settings.brand_name,
    description: t.meta.siteDescription,
    url: SITE_URL,
    image: `${SITE_URL}${SHARE_IMAGE.url}`,
    logo: `${SITE_URL}/icon.png`,
    ...(phone ? { telephone: `+${phone}` } : {}),
    address: { "@type": "PostalAddress", ...POSTAL_ADDRESS },
    hasMap: MAPS_URL,
    ...(settings.facebook_url ? { sameAs: [settings.facebook_url] } : {}),
  };
  return (
    <PageTransition>
      <script
        type="application/ld+json"
        // Escaped so text from Admin can never close the script tag
        dangerouslySetInnerHTML={{ __html: JSON.stringify(business).replace(/</g, "\\u003c") }}
      />
      <HomeView settings={settings} showcase={showcase.products} featured={showcase.featured} quotes={quotes} feedback={feedback} faqs={faqs} />
    </PageTransition>
  );
}
