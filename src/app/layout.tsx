import type { Metadata } from "next";
import { SHARE_IMAGE, SITE_URL } from "@/lib/site";
import localFont from "next/font/local";
import { LOCALE_INFO } from "@/lib/i18n/locales";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import "./globals.css";

// The owner's display fonts (free for personal use only: buy commercial web licences
// before the site goes live, see DESIGN.md). That covers Shock Surgent, Vorcas,
// Haunted Varsity and Purgatory. Each covers the whole weight range so browsers never
// fake a bold version.
// WOFF2 copies of the owner's files (DESIGN.md, Revision 25): 342 KiB of fonts became 90 KiB. The original
// .otf/.ttf files stay beside them, with Purgatory's licence text.
const shock = localFont({
  src: "./fonts/Shock Surgent.woff2",
  variable: "--font-shock",
  weight: "100 900",
  display: "swap",
  fallback: ["Archivo Variable", "sans-serif"],
});
const vorcas = localFont({
  src: "./fonts/Vorcas-Regular.woff2",
  variable: "--font-vorcas",
  // Only the home page's moving strip, far below the first screen: not fetched ahead of the hero
  preload: false,
  weight: "100 900",
  display: "swap",
  fallback: ["Archivo Variable", "sans-serif"],
});
// Haunted Varsity (Pian45 Studio): the "Ready to order" heading. Personal use only, like the others.
const varsity = localFont({
  src: "./fonts/Haunted Varsity.woff2",
  variable: "--font-varsity",
  // Only the "Ready to order" stamp at the end of the home page: not fetched ahead of the hero
  preload: false,
  weight: "100 900",
  display: "swap",
  fallback: ["Archivo Variable", "sans-serif"],
});
// Purgatory (1001Fonts, "Free For Personal Use"; licence text beside the file): the script
// "to fabric." in the home hero. A business website needs the author's written permission.
const purgatory = localFont({
  src: "./fonts/Purgatory.woff2",
  variable: "--font-purgatory",
  weight: "100 900",
  display: "swap",
  fallback: ["cursive"],
});

// Title and description in the visitor's language (DESIGN.md, Revision 13)
export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t.meta.siteTitle, template: "%s | TurboPrint" },
    description: t.meta.siteDescription,
    // How a shared link looks on WhatsApp, Facebook and the like (a design's page uses its own photo)
    openGraph: {
      type: "website",
      siteName: "TurboPrint",
      title: t.meta.siteTitle,
      description: t.meta.siteDescription,
      locale: locale === "ms" ? "ms_MY" : "en_MY",
      images: [{ ...SHARE_IMAGE, alt: t.meta.shareImageAlt }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    // data-scroll-behavior="smooth": the CSS's smooth scrolling is for jumps within a page (the guide's
    // "on this page" links). Changing page, and Back to a remembered place, happen at once instead of
    // gliding from the top (Next 16 and vinext both honour it; DESIGN.md, Revision 26).
    <html
      lang={LOCALE_INFO[locale].htmlLang}
      data-scroll-behavior="smooth"
      className={`${shock.variable} ${vorcas.variable} ${varsity.variable} ${purgatory.variable}`}
    >
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
