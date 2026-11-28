import type { Metadata } from "next";
import Image from "next/image";
import background from "../../../../public/assets/images/contact-background.webp";
import { ArrowIcon, FacebookIcon, MapPinIcon, WhatsAppIcon } from "@/components/icons";
import { PageTransition } from "@/components/site/PageTransition";
import { ADDRESS_LINES, MAPS_URL } from "@/lib/business";
import { getSettings } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/server";
import { orderMessage, whatsappLink } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).meta.contact, alternates: { canonical: "/contact" } };
}

const RING = "grid h-10 w-10 place-items-center rounded-full border border-fg/15 text-fg";
// The link covers its whole block, so the block is one big target but reads as one short link
const MORE = "mt-4 inline-flex items-center gap-2 font-semibold text-primary-text after:absolute after:inset-0";
const ARROW = <ArrowIcon className="h-4 w-4 transition-transform duration-250 group-hover:translate-x-1" />;

/**
 * Contact (DESIGN.md, Revision 17): "light through the weave". The owner's glassy blue swirl, its
 * white made transparent (contact-background.webp, built by scripts/contact-background.mjs), breathes
 * behind the page and fades into the white: from the right and from under the header on wide
 * screens, as a band across the page on phones. One reading column on the white: the heading,
 * WhatsApp as the main action (what it's for, and a green button), then Facebook and the address.
 */
export default async function ContactPage() {
  const [settings, t] = await Promise.all([getSettings(), getDictionary()]);
  const waLink = whatsappLink(settings.whatsapp_number, orderMessage(settings.whatsapp_message ?? `Hi ${settings.brand_name}! Saya nak bertanya berkenaan produk anda.`));

  return (
    <PageTransition>
      {/* Slides up under the frosted header, so the swirl flows in from behind it */}
      <section className="relative -mt-16 overflow-x-clip">
        <div className="relative mx-auto max-w-[1440px] px-5 pt-32 md:px-8 lg:grid lg:min-h-[min(100svh,58rem)] lg:grid-cols-12 lg:items-center lg:pt-28 lg:pb-16 xl:px-12">
          <div className="lg:col-span-6">
            {/* Wide screens: a little smaller than other pages, so the longest word ("BERBUAL") fits
                its half of the page at every width */}
            <h1 className="text-display enter-rise lg:text-[clamp(3rem,6.6vw,6.25rem)]">{t.contact.title}</h1>
            <p className="mt-6 max-w-[44ch] text-lg leading-relaxed text-fg-muted">{t.contact.intro}</p>

            {/* The swirl. Phones and tablets: a band across the page, here in the column.
                Wide screens: the right of the page and up under the header, bleeding off the edge,
                its bright core kept clear of the words. */}
            <div
              aria-hidden="true"
              className="contact-art pointer-events-none relative -mx-5 my-6 aspect-[4/3] max-h-96 select-none md:-mx-8 lg:absolute lg:inset-y-0 lg:right-[calc(50%-50vw)] lg:left-[36%] lg:m-0 lg:aspect-auto lg:max-h-none"
            >
              <Image
                src={background}
                alt=""
                fill
                preload
                quality={90}
                // Wide screens: it fills its area by height, so it's drawn about 90% of the window wide;
                // a retina laptop gets the full 2940px picture
                sizes="(min-width: 1024px) 90vw, 100vw"
                className="object-cover object-center lg:object-[72%_50%]"
              />
            </div>

            {/* The main way: WhatsApp, for questions and orders */}
            <div className="relative lg:mt-10">
              {waLink ? (
                <>
                  <h2 className="flex items-center gap-4 text-2xl font-semibold tracking-[-0.01em]">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-whatsapp text-fg">
                      <WhatsAppIcon className="h-6 w-6" />
                    </span>
                    {t.contact.chatTitle}
                  </h2>
                  <p className="mt-3 text-lg text-fg-muted sm:pl-16">{t.contact.chatText}</p>
                  <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp mt-6 gap-2 sm:ml-16">
                    <WhatsAppIcon className="h-5 w-5" />
                    {t.contact.startChat}
                  </a>
                </>
              ) : (
                <>
                  <h2 className="text-lg font-semibold">{t.contact.soonTitle}</h2>
                  <p className="mt-2 text-fg-muted">{t.contact.soonText}</p>
                </>
              )}
            </div>

            {/* The other two: past work, and where we are */}
            <div className="relative mt-10 grid gap-10 border-t border-fg/10 pt-8 sm:grid-cols-2 sm:gap-8">
              {settings.facebook_url && (
                <div className="group relative">
                  <span className={RING}>
                    <FacebookIcon className="h-5 w-5" />
                  </span>
                  <h2 className="mt-4 text-lg font-semibold">{t.contact.facebookTitle}</h2>
                  <p className="mt-1.5 text-fg-muted">{t.contact.facebookText}</p>
                  <a href={settings.facebook_url} target="_blank" rel="noopener noreferrer" className={MORE}>
                    {t.contact.visitPage} {ARROW}
                  </a>
                </div>
              )}
              <div className="group relative">
                <span className={RING}>
                  <MapPinIcon className="h-5 w-5" />
                </span>
                <h2 className="mt-4 text-lg font-semibold">{t.contact.findTitle}</h2>
                <address className="mt-1.5 leading-relaxed text-fg-muted not-italic">
                  {ADDRESS_LINES.map((line) => (
                    <span key={line} className="block">{line}</span>
                  ))}
                </address>
                <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className={MORE}>
                  {t.contact.openMaps} {ARROW}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
