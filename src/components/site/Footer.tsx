import Image from "next/image";
// 4x AI-upscaled (Real-ESRGAN) version of "Framer_ Free website builder and AI design agent.jpg"
import footerGlow from "../../../public/assets/images/footer-glow-hd.jpg";
import { FacebookIcon, MapPinIcon, WhatsAppIcon } from "@/components/icons";
import { BrandLogo } from "@/components/site/BrandLogo";
import { FlowLink } from "@/components/site/FlowLink";
import { ADDRESS_LINES, MAPS_URL } from "@/lib/business";
import { getDictionary } from "@/lib/i18n/server";
import type { Category, Settings } from "@/lib/types";

// Text sits on the dark footer, so it uses white at set strengths (all pass 4.5:1 on the black top of the image)
const linkClass = "text-white/70 transition-colors duration-150 hover:text-white";
// Icon circle inside a labelled link; it brightens when the whole link is hovered
const iconClass =
  "grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/25 text-white/80 transition-colors duration-150 group-hover:border-white group-hover:bg-white/10 group-hover:text-white";

/**
 * Footer: the mirror of the hero. The white page fades down into black; the logo and links
 * sit on calm black, and the blue light ribbons glow in their own band along the bottom edge.
 */
export async function Footer({
  settings,
  waLink,
  categories,
}: {
  settings: Settings;
  waLink: string | null;
  categories: Category[];
}) {
  const t = await getDictionary();
  return (
    <footer className="relative mt-24 overflow-hidden bg-black text-white">
      {/* Top: the white page eases down into the black of the footer.
          Pages that already end in black (data-dark-page) hide it: see globals.css. */}
      <div
        aria-hidden="true"
        className="footer-fade pointer-events-none absolute inset-x-0 top-0 h-44 sm:h-56"
        style={{
          background:
            "linear-gradient(to bottom, #fbfbfd 0%, rgb(251 251 253 / 0.94) 13%, rgb(251 251 253 / 0.74) 28%, rgb(251 251 253 / 0.42) 45%, rgb(251 251 253 / 0.16) 62%, rgb(251 251 253 / 0.04) 80%, rgb(251 251 253 / 0) 100%)",
        }}
      />

      <div className="footer-top relative mx-auto max-w-[1440px] px-5 pt-52 sm:pt-64 md:px-8 xl:px-12">
        {/* Top row: round logo. WhatsApp contact lives in "Talk to us" below, so there's no separate button here. */}
        <div className="border-b border-white/15 pb-10">
          {/* The logo links home and carries the name for screen readers */}
          <FlowLink href="/" aria-label={t.footer.homeLink(settings.brand_name)} className="inline-block rounded-full">
            <BrandLogo size={72} className="ring-white/20" />
          </FlowLink>
          {settings.tagline && <p className="mt-5 max-w-xs text-white/70">{settings.tagline}</p>}
        </div>

        <div className="grid gap-10 border-b border-white/15 py-12 sm:grid-cols-3">
          <div>
            <p className="font-semibold">{t.footer.explore}</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><FlowLink href="/" className={linkClass}>{t.nav.home}</FlowLink></li>
              <li><FlowLink href="/catalogue" className={linkClass}>{t.nav.catalogue}</FlowLink></li>
              <li><FlowLink href="/guide" className={linkClass}>{t.nav.guide}</FlowLink></li>
              <li><FlowLink href="/about" className={linkClass}>{t.nav.about}</FlowLink></li>
              <li><FlowLink href="/contact" className={linkClass}>{t.nav.contact}</FlowLink></li>
            </ul>
          </div>

          <div>
            <p className="font-semibold">{t.footer.categories}</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.map((c) => (
                <li key={c.id}>
                  <FlowLink href={`/catalogue?category=${c.slug}`} className={linkClass}>{c.name}</FlowLink>
                </li>
              ))}
              <li><FlowLink href="/catalogue" className={linkClass}>{t.footer.allProducts}</FlowLink></li>
            </ul>
          </div>

          <div>
            <p className="font-semibold">{t.footer.talkToUs}</p>
            {/* WhatsApp = contact and orders; Facebook = past work, for reference */}
            <ul className="mt-4 space-y-3 text-sm">
              {waLink ? (
                <li>
                  <a href={waLink} target="_blank" rel="noopener noreferrer" className={`group flex items-center gap-3 ${linkClass}`}>
                    <span className={iconClass}><WhatsAppIcon /></span>
                    {t.footer.chatOnWhatsApp}
                  </a>
                </li>
              ) : (
                <li><FlowLink href="/contact" className={linkClass}>{t.footer.contactPage}</FlowLink></li>
              )}
              {settings.facebook_url && (
                <li>
                  <a href={settings.facebook_url} target="_blank" rel="noopener noreferrer" className={`group flex items-center gap-3 ${linkClass}`}>
                    <span className={iconClass}><FacebookIcon /></span>
                    {t.footer.facebook}
                  </a>
                </li>
              )}
              {/* Where we are: opens Google Maps */}
              <li>
                <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className={`group flex items-start gap-3 ${linkClass}`}>
                  <span className={iconClass}><MapPinIcon /></span>
                  <address className="pt-1.5 leading-relaxed not-italic">
                    {ADDRESS_LINES.map((line) => (
                      <span key={line} className="block">{line}</span>
                    ))}
                    <span className="sr-only">({t.footer.mapsHint})</span>
                  </address>
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom band: the blue light ribbons glow along the bottom edge, below all the links.
          Its top fades into the black (see .footer-glow), and the © line sits in that dark part. */}
      <div className="relative h-56 sm:h-72 lg:h-80">
        <div aria-hidden="true" className="footer-glow pointer-events-none absolute inset-0">
          <Image src={footerGlow} alt="" fill quality={90} sizes="100vw" className="object-cover object-bottom opacity-85" />
        </div>
        <p className="relative mx-auto max-w-[1440px] px-5 pt-6 text-sm text-white/60 md:px-8 xl:px-12">
          © {new Date().getFullYear()} {settings.brand_name}
        </p>
      </div>
    </footer>
  );
}
