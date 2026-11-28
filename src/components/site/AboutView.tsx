import Image from "next/image";
// 4x AI-upscaled (Real-ESRGAN) version of "download (1).jpg": black satin lit with electric blue
import satin from "../../../public/assets/images/about-satin-hd.jpg";
import { FacebookIcon, WhatsAppIcon } from "@/components/icons";
import { FlowLink } from "@/components/site/FlowLink";
import { getDictionary } from "@/lib/i18n/server";
import type { Category, Media, Settings } from "@/lib/types";
import { imageUrl, orderMessage, whatsappLink } from "@/lib/utils";

const wrap = "mx-auto max-w-[1440px] px-5 md:px-8 xl:px-12";
// Sections meet without lines (DESIGN.md, Revision 22): 88px + 88px between them on desktop, 64 + 64 on phones
const inner = "py-16 lg:py-22";
/** How it works: side by side on wide screens, so each step starts a little after the one before it
    (--i, .reveal-step). Stacked on phones, where their places on the page already space them out. */
const STEP_DELAY = ["", "lg:[--i:1]", "lg:[--i:2]", "lg:[--i:3]", "lg:[--i:4]"];
// Big statement lines: the story's headline and the closing call to action
const statementType = "font-display text-[clamp(2.5rem,6.4vw,6rem)] leading-[0.92] uppercase text-balance";

/*
 * The owner's About text (Admin > Settings), cut into short pieces that are quick to scan.
 * The lead under "About us" is the first sentence of that text, and the big statement is the
 * tagline, so both still follow Admin (in the visitor's language). The wording of the pieces
 * below is in the dictionaries (lib/i18n, about).
 */
const FOUNDED = 2026;

/**
 * The About page as a garment: the owner's satin is the fabric the whole page is printed on
 * (fixed, so the content scrolls over it), the hero ends in a curved seam with stitching, the
 * values are stitched patches over a jersey back (name and number, in type only), and the
 * order steps run along a stitched thread. Dark all the way down into the black footer.
 */
export async function AboutView({
  settings,
  team,
  categories,
}: {
  settings: Settings;
  /** Team / on-site photos from Admin > Photos. The team section only shows when there are some. */
  team: Media[];
  /** Catalogue categories: the "What we make" rows, each linking to its designs */
  categories: Pick<Category, "id" | "name" | "slug">[];
}) {
  const t = await getDictionary();
  const waLink = whatsappLink(settings.whatsapp_number, orderMessage(settings.whatsapp_message ?? `Hi ${settings.brand_name}! Saya nak bertanya berkenaan produk anda.`));
  const firstSentence = settings.about?.trim().split(/(?<=[.!?])\s+/)[0];
  const lead = firstSentence && firstSentence.length <= 180 ? firstSentence : t.about.defaultLead;
  const statement = settings.tagline || t.about.statement;
  const highlights = (settings.highlights ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 4);
  const featured = team.length > 2; // with three or more photos, the first one gets a bigger slot

  // In-page links, in page order
  const sections = [
    { id: "story", label: t.about.sections.story },
    { id: "make", label: t.about.sections.make },
    { id: "how", label: t.about.sections.how },
    ...(team.length > 0 ? [{ id: "team", label: t.about.sections.team }] : []),
  ];

  return (
    // Slides up under the header (-mt-16). The header is transparent over the hero (data-hero) and
    // frosted night below it (data-dark-page), and the page runs straight into the black footer.
    <div data-dark-page className="about-page relative isolate -mt-16 text-white">
      {/* The satin, fixed so the page scrolls over the fabric. Dimmed a little, and darker on the
          left where the headline sits, so the words blend into it and stay easy to read. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-night">
        <Image src={satin} alt="" fill preload placeholder="blur" quality={90} sizes="100vw" className="object-cover opacity-80" />
        {/* Phones: text runs the full width, so the dimming does too. Wider screens: only the left. */}
        <div className="absolute inset-0 bg-[linear-gradient(100deg,rgb(5_8_19/0.78)_0%,rgb(5_8_19/0.55)_55%,rgb(5_8_19/0.3)_100%)] md:bg-[linear-gradient(100deg,rgb(5_8_19/0.82)_0%,rgb(5_8_19/0.62)_45%,rgb(5_8_19/0.15)_75%,rgb(5_8_19/0)_90%)]" />
      </div>

      {/* ---------- Hero ---------- */}
      <section data-hero className="flex min-h-[min(100svh,56rem)] flex-col justify-center">
        <div className={`${wrap} leave-on-scroll w-full pt-32 pb-[calc(var(--curve)+3rem)]`}>
          <h1 className="text-display">
            <span className="hero-line">
              <span>{t.about.title}</span>
            </span>
          </h1>
          {/* A soft dark halo keeps the words clear where a bright fold of satin runs behind them */}
          <p
            className="hero-after mt-6 max-w-[36ch] text-lg leading-relaxed text-white/85 [text-shadow:0_1px_18px_rgb(5_8_19/0.9)] sm:text-xl"
            style={{ "--i": 1 } as React.CSSProperties}
          >
            {lead}
          </p>
          <nav aria-label={t.about.onThisPage} className="hero-after mt-10" style={{ "--i": 2 } as React.CSSProperties}>
            <ul className="flex flex-wrap gap-2.5">
              {sections.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="inline-flex min-h-11 items-center rounded-full border border-white/20 bg-night/45 px-5 text-sm font-medium text-white/85 transition-colors duration-150 hover:border-white/50 hover:bg-night/70 hover:text-white"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      {/* ---------- Below the seam: the satin shows through a night veil ---------- */}
      <div className="relative">
        <div aria-hidden="true" className="about-veil -z-1" />
        {/* Stitching just under the seam */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 10"
          preserveAspectRatio="none"
          overflow="visible"
          className="pointer-events-none absolute inset-x-0 -top-(--curve) -z-1 h-(--curve) w-full"
        >
          <path d="M0 9.2C28 10.6 62 5.2 100 1" fill="none" stroke="rgb(255 255 255 / 0.3)" strokeWidth="1.5" strokeDasharray="8 7" vectorEffect="non-scaling-stroke" />
        </svg>

        {/* ---------- Our story: the statement, then the values as patches over the jersey back ---------- */}
        <section id="story" aria-labelledby="story-title">
          <div className={`${wrap} pt-6 pb-16 lg:pb-22`}>
            <div className="mx-auto max-w-4xl text-center">
              <h2 id="story-title" className="text-label text-ice">{t.about.sections.story}</h2>
              <p className={`reveal-wipe mt-5 ${statementType}`}>{statement}</p>
              <p className="mx-auto mt-7 max-w-[46ch] text-lg leading-relaxed text-white/75">{t.about.story}</p>
            </div>

            <div className="relative mt-16 grid items-center lg:mt-24 lg:grid-cols-12">
              {/* Jersey back: the name bar and number of a TurboPrint shirt, in type only (no drawing) */}
              {/* Right-aligned on wide screens, so the patches cross the number but never the name */}
              <figure className="relative text-center select-none lg:col-span-8 lg:col-start-5 lg:row-start-1 lg:text-right">
                <figcaption className="text-sm font-medium text-ice">{t.about.founded(FOUNDED)}</figcaption>
                <div aria-hidden="true">
                  <p className="mt-3 font-display text-[clamp(1.75rem,4.6vw,4rem)] leading-none text-white/85 uppercase">{settings.brand_name}</p>
                  <p className="jersey-number mt-2 font-display text-[clamp(11rem,34vw,27rem)] leading-[0.8]">{String(FOUNDED).slice(-2)}</p>
                </div>
              </figure>

              <ul className="relative z-10 -mt-14 grid gap-4 sm:-mt-28 lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:mt-0 lg:gap-5">
                {t.about.values.map((v, i) => (
                  <li key={v.title} className={`patch reveal reveal-step p-7 backdrop-blur-xl sm:p-8 ${i === 1 ? "lg:ml-20" : ""}`} style={{ "--i": i } as React.CSSProperties}>
                    <h3 className="text-h2">{v.title}</h3>
                    <p className="mt-3 max-w-[42ch] leading-relaxed text-white/75">{v.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ---------- What we make: the catalogue's categories, each a way in ---------- */}
        <section id="make" aria-labelledby="make-title">
          <div className={`${wrap} ${inner} grid gap-12 lg:grid-cols-12 lg:gap-8`}>
            <div className="lg:col-span-5">
              <h2 id="make-title" className="text-h1 reveal-wipe">{t.about.sections.make}</h2>
              <p className="mt-5 max-w-[40ch] text-lg leading-relaxed text-white/75">{t.about.make}</p>
              {highlights.length > 0 && (
                <ul className="mt-8 grid gap-3.5">
                  {highlights.map((h) => (
                    <li key={h} className="flex items-center gap-3 font-medium text-white/90">
                      <span aria-hidden="true" className="h-2 w-2 shrink-0 rotate-45 bg-primary" />
                      {h}
                    </li>
                  ))}
                </ul>
              )}
              <FlowLink href="/catalogue" className="btn mt-10 bg-white text-fg hover:bg-primary hover:text-white">
                {t.about.browseCatalogue}
              </FlowLink>
            </div>

            {categories.length > 0 && (
              <ul className="border-t border-white/15 lg:col-span-7">
                {categories.map((c, i) => (
                  <li key={c.id} className="reveal reveal-step border-b border-white/15" style={{ "--i": i } as React.CSSProperties}>
                    <FlowLink
                      href={`/catalogue?category=${c.slug}`}
                      className="group flex items-center justify-between gap-6 py-5 sm:py-6"
                    >
                      <span className="font-display text-[clamp(1.75rem,4vw,3.25rem)] leading-none uppercase transition-[translate,color] duration-200 ease-enter group-hover:translate-x-2 group-hover:text-ice">
                        {c.name}
                      </span>
                      <span className="shrink-0 text-sm font-medium text-white/60 transition-colors duration-150 group-hover:text-white">{t.about.seeDesigns}</span>
                    </FlowLink>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* ---------- How it works: the order steps along a stitched thread ---------- */}
        <section id="how" aria-labelledby="how-title">
          <div className={`${wrap} ${inner}`}>
            <h2 id="how-title" className="text-h1 reveal-wipe">{t.about.sections.how}</h2>
            <p className="mt-5 max-w-[44ch] text-lg leading-relaxed text-white/75">{t.about.howIntro}</p>

            <div className="relative mt-14 lg:mt-20">
              {/* The thread: down the left on phones, across the top on wide screens */}
              <span aria-hidden="true" className="absolute top-7 bottom-7 left-7 border-l border-dashed border-white/25 lg:right-0 lg:bottom-auto lg:border-t lg:border-l-0" />
              <ol className="relative grid gap-5 lg:grid-cols-5">
                {t.about.steps.map((s, i) => (
                  // Wide screens: number row on top, card row takes the rest, so all cards line up and match
                  <li key={s.title} className={`reveal reveal-step grid grid-cols-[3.5rem_1fr] gap-x-4 lg:grid-cols-1 lg:grid-rows-[auto_1fr] lg:gap-y-6 ${STEP_DELAY[i] ?? ""}`}>
                    <span aria-hidden="true" className="grid h-14 w-14 place-items-center self-start rounded-full bg-night font-display text-2xl ring-1 ring-white/30">
                      {i + 1}
                    </span>
                    <div className="patch h-full p-6">
                      <h3 className="text-h2">{s.title}</h3>
                      <p className="mt-2 leading-relaxed text-white/70">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ---------- Our team (from Admin > Photos), only once there are photos ---------- */}
        {team.length > 0 && (
          <section id="team" aria-labelledby="team-title">
            <div className={`${wrap} ${inner}`}>
              <h2 id="team-title" className="text-h1 reveal-wipe">{t.about.sections.team}</h2>
              <p className="mt-5 max-w-[44ch] text-lg leading-relaxed text-white/75">{t.about.teamIntro}</p>
              <ul className="mt-12 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
                {team.map((m, i) => (
                  <li key={m.id} className={featured && i === 0 ? "col-span-2 lg:row-span-2" : ""}>
                    <figure className="relative h-full overflow-hidden rounded-[1.25rem] bg-night ring-1 ring-white/12">
                      <div className={`relative ${featured && i === 0 ? "aspect-4/5 sm:aspect-video lg:aspect-auto lg:h-full" : "aspect-4/5"}`}>
                        <Image
                          src={imageUrl(m.image_path)}
                          alt={m.title ?? m.caption ?? t.about.teamAlt(settings.brand_name)}
                          fill
                          sizes={featured && i === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
                          className="object-cover"
                        />
                      </div>
                      {(m.title || m.caption) && (
                        <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 via-black/45 to-transparent p-4 pt-14 sm:p-5 sm:pt-16">
                          {m.title && <span className="block font-display text-lg leading-none uppercase sm:text-xl">{m.title}</span>}
                          {m.caption && <span className="mt-1.5 block text-sm text-white/75">{m.caption}</span>}
                        </figcaption>
                      )}
                    </figure>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* ---------- Closing call to action: the veil thins, so the satin glows again ---------- */}
        <section aria-labelledby="cta-title">
          <div className={`${wrap} pt-16 pb-28 text-center lg:pt-22 lg:pb-40`}>
            <h2 id="cta-title" className={`reveal-wipe ${statementType}`}>{t.about.ctaTitle}</h2>
            <p className="mx-auto mt-6 max-w-[44ch] text-lg leading-relaxed text-white/80">
              {t.about.ctaText}
            </p>
            <div className="mt-10 flex flex-col items-center gap-5 sm:flex-row sm:justify-center sm:gap-8">
              {waLink && (
                <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp min-h-14 px-8 text-base">
                  <WhatsAppIcon className="h-5 w-5" /> {t.about.chatOnWhatsApp}
                </a>
              )}
              {settings.facebook_url && (
                <a
                  href={settings.facebook_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-white/75 underline-offset-4 transition-colors duration-150 hover:text-white hover:underline"
                >
                  <FacebookIcon className="h-4 w-4" /> {t.about.pastWork}
                </a>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
