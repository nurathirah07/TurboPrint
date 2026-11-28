import Image from "next/image";
import { FacebookIcon, PenIcon, ShirtIcon, TruckIcon, WhatsAppIcon } from "@/components/icons";
import { FaqList } from "@/components/site/FaqList";
import { FlowLink } from "@/components/site/FlowLink";
import { FeedbackCarousel } from "@/components/site/FeedbackCarousel";
import { FeedbackWheel } from "@/components/site/FeedbackWheel";
import { HeroArt } from "@/components/site/HeroArt";
import { ProductShowcase } from "@/components/site/ProductShowcase";
import { SectionTitle } from "@/components/site/SectionTitle";
import { StoryLink } from "@/components/site/StoryLink";
// The About band's background: pale blue-white mist into near-black ("download (2).jpg")
import aboutMist from "../../../public/assets/images/about-mist.jpg";
import { getDictionary } from "@/lib/i18n/server";
import { DEFAULT_SETTINGS, type CustomerQuote, type Faq, type Media, type Product, type Settings } from "@/lib/types";
import { normalizePhone, orderMessage, whatsappLink } from "@/lib/utils";


const wrap = "mx-auto max-w-[1440px] px-5 md:px-8 xl:px-12";

/** The three promises under the hero, in order, each with its icon (words: t.home.promises) */
const PROMISES = [
  { key: "design", Icon: PenIcon },
  { key: "minimum", Icon: ShirtIcon },
  { key: "delivery", Icon: TruckIcon },
] as const;
// Sections meet without lines (DESIGN.md, Revision 21): 88px + 88px between them on desktop, 64 + 64 on phones
const sectionInner = `${wrap} py-16 lg:py-22`;

/**
 * The home page, in the order of the whiteboard plan:
 * hero → About us band → best sellers → customer feedback → FAQs → contact.
 * No prices anywhere: every order is quoted on WhatsApp.
 */
export async function HomeView({
  settings,
  showcase,
  featured,
  quotes,
  feedback,
  faqs,
}: {
  settings: Settings;
  /** Up to 8 designs for the moving row (lib/data.ts, getShowcase) */
  showcase: Product[];
  /** True when they are the owner's best sellers; false when they are just the first designs */
  featured: boolean;
  /** Customers' own words (Admin > Feedback) */
  quotes: CustomerQuote[];
  /** Screenshots of customers' messages (Admin > Photos) */
  feedback: Media[];
  faqs: Faq[];
}) {
  const t = await getDictionary();
  // The headline breaks where the owner pressed Enter in Admin > Settings; with no line breaks, after each sentence
  const typedLines = (settings.hero_title || DEFAULT_SETTINGS.hero_title || "").split("\n").map((l) => l.trim()).filter(Boolean);
  const heroLines = typedLines.length > 1 ? typedLines : typedLines.flatMap((l) => l.split(/(?<=[.!?])\s+/));
  // The first line is in the display face. With two or more lines, the last is the script (a signature)
  const scriptLine = heroLines.length > 1 ? heroLines[heroLines.length - 1] : null;
  const displayLines = scriptLine ? heroLines.slice(0, -1) : heroLines;
  // The subtitle and buttons wait for the script line to be written in (.hero-sign, from 380ms)
  const afterStart = scriptLine ? heroLines.length + 2 : heroLines.length;
  const waLink = whatsappLink(settings.whatsapp_number, orderMessage(settings.whatsapp_message ?? `Hi ${settings.brand_name}! Saya nak bertanya berkenaan produk anda.`));
  const phone = normalizePhone(settings.whatsapp_number);

  return (
    <>
      {/* ---------- Hero (DESIGN.md, Revisions 6 and 7): centred copy over the designs ----------
          It slides up under the navbar (-mt-16), which turns transparent over it (data-hero).
          The section colour is the image's edge colour, so there is no seam on phones. */}
      {/* z-[1]: above the About band's background, which reaches up behind the hero's fading
          bottom so the hero dissolves into the band's black */}
      <section data-hero className="hero-home relative z-[1] -mt-16 overflow-hidden bg-[#04060B]">
        {/* Centred, in the image's empty top half, and always above the necks (.hero-copy) */}
        <div className="hero-copy relative z-10 flex flex-col items-center px-5 text-center md:px-8 xl:px-12">
          {/* Decorative: the first two phrases of the moving strip, with its diamond */}
          <p aria-hidden="true" className="flex items-center gap-4 text-sm font-medium text-white/62">
            <span className="h-px w-6 bg-white/30 sm:w-12" />
            {t.home.strip[0]}
            <span className="h-1 w-1 rotate-45 bg-volt" />
            {t.home.strip[1]}
            <span className="h-px w-6 bg-white/30 sm:w-12" />
          </p>

          {/* Entrance: the display lines rise out of their masks, the script line is written in
              (.hero-sign), then the subtitle and buttons follow */}
          <h1 className="text-display mt-4.5 flex flex-col items-center text-[length:var(--hero-type)] text-white">
            {/* Keyed by position: the owner may repeat a line. The trailing space keeps words
                apart for screen readers when a line has no full stop (it takes no room). */}
            {displayLines.map((line, i) => (
              <span key={i} className="hero-line relative z-[1]">
                <span style={{ "--i": i } as React.CSSProperties}>
                  {line}{" "}
                </span>
              </span>
            ))}
            {/* Like a signature under the first line. Never inside an overflow-hidden box, or the
                swashes get cut. Its bottom padding keeps the long "f" tail clear of the subtitle. */}
            {scriptLine && (
              <span className="hero-sign font-script relative z-[2] block pb-[0.65em] text-[1.26em] leading-none tracking-normal text-volt lowercase [transform:rotate(-4deg)_translateX(10%)]">
                {scriptLine}
              </span>
            )}
          </h1>

          {settings.hero_subtitle && (
            <p className="hero-after hero-sub relative max-w-[64ch] text-lg leading-[1.6] text-balance text-white/75" style={{ "--i": afterStart } as React.CSSProperties}>
              {settings.hero_subtitle}
            </p>
          )}
          <div
            className="hero-after mt-6 flex flex-wrap justify-center gap-3 max-[400px]:w-full max-[400px]:flex-col"
            style={{ "--i": afterStart + 1 } as React.CSSProperties}
          >
            <FlowLink href="/catalogue" className="btn bg-white text-fg hover:bg-primary hover:text-white">
              {t.home.browseCatalogue}
            </FlowLink>
            {waLink && (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn border-white/40 text-white hover:border-white hover:bg-white/10"
              >
                <WhatsAppIcon className="h-4 w-4" /> {t.home.whatsappUs}
              </a>
            )}
          </div>
        </div>

        {/* The artwork (Revision 7): light streaks behind everything, and the three designs at 60%
            opacity, arranged as in the owner's reference. Wide screens: behind the copy.
            Phones and tablets: under the buttons. */}
        <HeroArt />
      </section>

      {/* ---------- About us (DESIGN.md, Revision 8) ----------
          The hero's dark runs on into this band: black under the copy, then it lightens through
          blue to a bright horizon and mists into the white page before the best sellers. */}
      <section aria-labelledby="home-about" className="about-band relative isolate">
        <div aria-hidden="true" className="about-band-bg">
          <div className="about-band-mist">
            <Image src={aboutMist} alt="" fill quality={90} sizes="100vw" className="object-fill" />
          </div>
        </div>
        <div className={`${wrap} flex flex-col items-center text-center`}>
          {/* The three promises (DESIGN.md, Revision 14): the first thing under the hero, on the black.
              Phones: one column, icon beside the words. Wider: three columns with hairlines between. */}
          <ul
            aria-label={t.home.promisesLabel}
            className="mb-16 grid w-full max-w-xs gap-5 text-left sm:mb-24 sm:max-w-4xl sm:grid-cols-3 sm:gap-0 sm:text-center"
          >
            {PROMISES.map(({ key, Icon }, i) => (
              <li
                key={key}
                className={`reveal reveal-step flex items-center gap-4 sm:flex-col sm:px-6 ${i > 0 ? "sm:border-l sm:border-white/12" : ""}`}
                style={{ "--i": i } as React.CSSProperties}
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-ice ring-1 ring-white/25">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-lg leading-snug font-semibold text-balance text-white">{t.home.promises[key]}</span>
              </li>
            ))}
          </ul>

          <h2 id="home-about" className="text-h1 reveal-wipe text-white">
            {t.home.aboutTitle}
          </h2>
          <p className="reveal mt-6 max-w-[44ch] text-lg leading-relaxed text-balance text-white/80 sm:text-xl">
            {t.home.aboutText}
          </p>
          <div className="reveal mt-10">
            <StoryLink />
          </div>
        </div>
      </section>

      {/* ---------- Moving strip in the speed face ---------- */}
      <div aria-hidden="true" className="mt-10 overflow-hidden border-y border-fg/10 py-5">
        <div className="animate-marquee flex w-max">
          {[0, 1].map((half) => (
            <p key={half} className="font-speed flex shrink-0 items-center text-2xl text-fg-muted uppercase sm:text-3xl">
              {[...t.home.strip, ...t.home.strip].map((item, i) => (
                <span key={i} className="flex items-center">
                  <span className="px-8">{item}</span>
                  <span className="h-2 w-2 rotate-45 bg-primary" />
                </span>
              ))}
            </p>
          ))}
        </div>
      </div>

      {/* ---------- Best sellers (teaser) → catalogue ----------
          overflow-x-clip: the row glides in from the right, and must never make the page scroll sideways */}
      <section className="overflow-x-clip">
        <div className={`${wrap} pt-20 lg:pt-32`}>
          <SectionTitle
            title={featured ? t.home.bestSellers : t.home.latestDesigns}
            intro={showcase.length > 0 ? t.home.showcaseIntro : undefined}
          />
        </div>

        {showcase.length > 0 ? (
          // Full-width moving row of design tiles
          <div className="reveal-glide mt-12">
            <ProductShowcase products={showcase} phone={phone} brandName={settings.brand_name} />
          </div>
        ) : (
          <div className={`${wrap} mt-12`}>
            <div className="ink-field grain rounded-md px-8 py-16 sm:px-12">
              <p className="text-h2">{t.home.noDesignsTitle}</p>
              <p className="mt-3 max-w-[48ch] text-fg/80">
                {t.home.noDesignsText}
              </p>
            </div>
          </div>
        )}

        <div className={`${wrap} pt-10 pb-16 lg:pb-22`}>
          <FlowLink href="/catalogue" className="btn btn-primary">{t.home.seeAllDesigns}</FlowLink>
        </div>
      </section>

      {/* ---------- Customer feedback (DESIGN.md, Revision 19) ----------
          Their words on a turning wheel of cards (Admin > Feedback), full width under the heading,
          then any screenshots of their messages (Admin > Photos). Hidden until there is real
          feedback: nothing here is invented. */}
      {(quotes.length > 0 || feedback.length > 0) && (
        <section className="flow-tint pb-16 lg:pb-22" aria-labelledby="home-feedback">
          <div className={`${wrap} pt-16 lg:pt-22`}>
            <SectionTitle id="home-feedback" title={t.home.feedbackTitle} intro={t.home.feedbackIntro} />
          </div>
          {quotes.length > 0 && (
            <div className="reveal mt-6 lg:mt-10">
              <FeedbackWheel items={quotes} waLink={waLink} brandName={settings.brand_name} />
            </div>
          )}
          {feedback.length > 0 && (
            <div className={`${wrap} reveal ${quotes.length > 0 ? "mt-12 lg:mt-16" : "mt-12"}`}>
              <FeedbackCarousel items={feedback} />
            </div>
          )}
        </section>
      )}

      {/* ---------- FAQs (from Admin > FAQs) ---------- */}
      {faqs.length > 0 && (
        <section>
          <div className={`${sectionInner} grid gap-10 lg:grid-cols-12`}>
            <div className="lg:col-span-4">
              <h2 className="text-h1 reveal-wipe">{t.home.faqTitle}</h2>
              <p className="reveal mt-4 max-w-[36ch] text-fg-muted">{t.home.faqIntro}</p>
            </div>
            <div className="lg:col-span-8">
              <FaqList faqs={faqs} />
            </div>
          </div>
        </section>
      )}

      {/* ---------- Contact: the varsity-stamp moment ---------- */}
      {waLink && (
        <section>
          <div className={`${wrap} pt-16 lg:pt-22`}>
            {/* One line at every screen size: the size follows the container width (cqw) */}
            <div className="@container">
              <h2
                className="font-stamp reveal-wipe leading-[0.85] whitespace-nowrap uppercase"
                style={{ fontSize: "clamp(2rem, 11.5cqw, 11rem)" }}
              >
                {t.home.readyToOrder}
              </h2>
            </div>
            <div className="reveal reveal-step mt-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between" style={{ "--i": 2 } as React.CSSProperties}>
              <p className="max-w-[44ch] text-lg text-fg-muted">
                {t.home.readyText}
              </p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                {/* Facebook is a quiet reference link; WhatsApp stays the one action */}
                {settings.facebook_url && (
                  <a
                    href={settings.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-fg-muted underline-offset-4 transition-colors duration-150 hover:text-fg hover:underline"
                  >
                    <FacebookIcon className="h-4 w-4" /> {t.home.pastWork}
                  </a>
                )}
                <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
                  <WhatsAppIcon className="h-5 w-5" /> {t.home.chatOnWhatsApp}
                </a>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
