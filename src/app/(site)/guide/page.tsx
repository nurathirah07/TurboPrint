import type { Metadata } from "next";
import Image from "next/image";
import { ArrowIcon, WhatsAppIcon } from "@/components/icons";
import { AskAboutSizes } from "@/components/site/AskAboutSizes";
import { CollarArt, hasCollarArt } from "@/components/site/CollarArt";
import { PageTransition } from "@/components/site/PageTransition";
import { SectionTitle } from "@/components/site/SectionTitle";
import { SizeGuide } from "@/components/site/SizeGuide";
import { getGuide, getSettings, type GuideCollarView, type GuideFabricView } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/server";
import { AGES, COLLAR_FAMILIES, CUTS, FABRIC_FAMILIES, parseChoice, rm, tierRanges } from "@/lib/guide";
import type { Dictionary } from "@/lib/i18n/en";
import { normalizePhone, orderMessage, whatsappLink } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.meta.guide, description: t.meta.guideDescription, alternates: { canonical: "/guide" } };
}

const wrap = "mx-auto max-w-[1440px] px-5 md:px-8 xl:px-12";
// Sections meet without lines (DESIGN.md, Revision 22): 88px + 88px between them on desktop, 64 + 64 on phones
const inner = "py-16 lg:py-22";

export default async function GuidePage({
  searchParams,
}: {
  searchParams: Promise<{ cut?: string; age?: string; unit?: string }>;
}) {
  const [params, settings, guide, t] = await Promise.all([searchParams, getSettings(), getGuide(), getDictionary()]);
  const hasWhatsApp = !!normalizePhone(settings.whatsapp_number);
  const tiers = tierRanges(guide.tiers);
  const showPrices = guide.priceListOn && tiers.length > 0;
  // The message stays in the owner's Malay template; the customer fills in the blanks
  const quoteHref = whatsappLink(settings.whatsapp_number, orderMessage(`Hi ${settings.brand_name}! Saya nak dapatkan sebut harga baju jersi.`));
  const fabricsBy = (mode: GuideFabricView["price_mode"]) => guide.fabrics.filter((f) => f.price_mode === mode);

  const index = [
    ...(showPrices
      ? [{ href: "#prices", name: t.guide.prices, count: t.guide.fromPrice(rm(Math.min(...tiers.map((tier) => tier.price)))) }]
      : []),
    { href: "#sizes", name: t.guide.sizeCharts, count: t.guide.chartCount(CUTS.length * AGES.length) },
    { href: "#fabrics", name: t.guide.fabrics, count: t.guide.fabricCount(guide.fabrics.length) },
    { href: "#collars", name: t.guide.collarTypes, count: t.guide.styleCount(guide.collars.length) },
  ];

  return (
    <PageTransition>
      {/* ---------- Header: title, one line, and what's on the page ---------- */}
      <header className={`${wrap} grid gap-10 pt-14 pb-16 lg:grid-cols-12 lg:items-end lg:gap-16 lg:pt-20 lg:pb-24`}>
        <div className="lg:col-span-7">
          <h1 className="text-display enter-rise">{t.guide.title}</h1>
          <p className="mt-5 max-w-[52ch] text-lg text-fg-muted">
            {t.guide.intro(guide.fabrics.length, guide.collars.length)}
          </p>
        </div>
        <nav aria-label={t.guide.onThisPage} className="lg:col-span-5">
          <ul className="border-t border-fg/10">
            {index.map((item) => (
              <li key={item.href} className="border-b border-fg/10">
                <a href={item.href} className="group flex items-center justify-between gap-6 py-5">
                  <span className="text-h2 transition-[translate,color] duration-200 ease-enter group-hover:translate-x-2 group-hover:text-primary-text">
                    {item.name}
                  </span>
                  <span className="flex shrink-0 items-center gap-3 text-sm font-medium text-fg-subtle tabular-nums transition-colors duration-150 group-hover:text-fg">
                    {item.count}
                    <ArrowIcon className="h-4 w-4 rotate-90" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {/* ---------- Prices (DESIGN.md, Revision 27): the owner's price list, edited in Admin > Jersey Guide.
          The quantity steps are a real table; add-ons and fabric prices sit beside it ---------- */}
      {showPrices && (
        <section id="prices" aria-labelledby="prices-title" className="flow-tint">
          <div className={`${wrap} ${inner}`}>
            <SectionTitle id="prices-title" title={t.guide.prices} intro={t.guide.pricesIntro} />

            <div className="mt-12 grid gap-14 lg:grid-cols-12 lg:gap-16">
              <table className="reveal w-full lg:col-span-7">
                <caption className="sr-only">{t.guide.prices}</caption>
                <thead>
                  <tr className="text-left text-sm text-fg-subtle">
                    <th scope="col" className="pb-3 font-medium">{t.guide.quantity}</th>
                    <th scope="col" className="pb-3 text-right font-medium">{t.guide.perPiece}</th>
                  </tr>
                </thead>
                <tbody>
                  {tiers.map((tier) => (
                    <tr key={tier.id} className="border-t border-fg/10">
                      <th scope="row" className="py-4 text-left text-lg font-medium tabular-nums">
                        {t.guide.pieces(tier.min_qty, tier.max_qty)}
                      </th>
                      <td className="py-4 text-right font-display text-3xl leading-none text-primary-text tabular-nums">
                        {rm(tier.price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="grid content-start gap-12 lg:col-span-5">
                {guide.addons.length > 0 && (
                  <div className="reveal">
                    <h3 className="font-semibold">{t.guide.addOns}</h3>
                    <p className="mt-1 text-sm text-fg-muted">{t.guide.addOnsIntro}</p>
                    <dl className="mt-4">
                      {guide.addons.map((addon) => (
                        <div key={addon.id} className="flex items-baseline justify-between gap-6 border-t border-fg/10 py-3">
                          <dt>{addon.name}</dt>
                          <dd className="font-semibold tabular-nums">+{rm(addon.price)}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                {guide.fabrics.length > 0 && (
                  <div className="reveal">
                    <h3 className="font-semibold">{t.guide.fabricPrices}</h3>
                    <dl className="mt-4">
                      <FabricPriceRow label={t.guide.includedFabrics} fabrics={fabricsBy("included")} />
                      <FabricPriceRow label={t.guide.upgradeFabrics} fabrics={fabricsBy("upgrade")} />
                      <FabricPriceRow label={t.guide.askFabrics} fabrics={fabricsBy("ask")} />
                    </dl>
                  </div>
                )}
              </div>
            </div>

            {(guide.priceNote || (hasWhatsApp && quoteHref)) && (
              <div className="reveal mt-14 flex flex-col gap-6 border-t border-fg/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
                {guide.priceNote ? <p className="max-w-[48ch] text-lg font-semibold">{guide.priceNote}</p> : <span />}
                {hasWhatsApp && quoteHref && (
                  <a href={quoteHref} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp min-h-14 shrink-0 text-base">
                    <WhatsAppIcon className="h-5 w-5" /> {t.guide.getQuote}
                  </a>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ---------- Size charts ---------- */}
      <section id="sizes" aria-labelledby="sizes-title">
        <div className={`${wrap} ${inner}`}>
          <SectionTitle id="sizes-title" title={t.guide.sizeCharts} intro={t.guide.sizesIntro} />
          <SizeGuide initial={parseChoice(params)} charts={guide.charts} pictures={guide.chartPictures} />

          {/* How to measure: real steps, so they keep their numbers */}
          <div className="reveal mt-20 grid gap-8 border-t border-fg/10 pt-10 lg:grid-cols-12 lg:gap-16">
            <h3 className="font-semibold lg:col-span-3">{t.guide.howToMeasure}</h3>
            <ol className="grid gap-8 sm:grid-cols-3 lg:col-span-9">
              {t.guide.steps.map((step, i) => (
                <li key={step} className="max-w-[34ch]">
                  <span aria-hidden="true" className="block font-display text-3xl leading-none text-primary-text">
                    {i + 1}
                  </span>
                  <p className="mt-3 text-fg-muted">{step}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ---------- Fabrics (DESIGN.md, Revisions 14 and 27): grouped by feel, laid out exactly like the
          collars below (group name and count on the left, a 4-column grid on the right), so the two
          sections share one column system. Each photo carries the fabric's price ---------- */}
      <section id="fabrics" aria-labelledby="fabrics-title" className={showPrices ? undefined : "flow-tint"}>
        <div className={`${wrap} ${inner}`}>
          <SectionTitle id="fabrics-title" title={t.guide.fabrics} intro={t.guide.fabricsIntro} />

          <div className="mt-12">
            {FABRIC_FAMILIES.map((family) => {
              const fabrics = guide.fabrics.filter((f) => f.family === family.id);
              if (fabrics.length === 0) return null;
              return (
                <div key={family.id} className="grid gap-6 border-t border-fg/10 py-10 lg:grid-cols-12 lg:gap-16">
                  <h3 className="reveal font-semibold lg:col-span-3">
                    {t.guide.fabricFamilies[family.id]} <span className="font-normal text-fg-subtle tabular-nums">{fabrics.length}</span>
                  </h3>
                  <ul className="stagger-grid grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:col-span-9 lg:grid-cols-4">
                    {fabrics.map((f) => (
                      <li key={f.id}>
                        <div className="relative aspect-square overflow-hidden rounded-[1.25rem] bg-surface">
                          {f.photo ? (
                            <Image
                              src={f.photo}
                              alt={t.guide.fabricAlt(f.name)}
                              fill
                              sizes="(min-width: 1024px) 18vw, (min-width: 640px) 33vw, 50vw"
                              className="object-cover"
                            />
                          ) : (
                            // No photo yet: the name stands in, so the grid keeps its rhythm
                            <span aria-hidden="true" className="absolute inset-0 grid place-items-center px-4 text-center font-display text-2xl text-fg-subtle">
                              {f.name}
                            </span>
                          )}
                          <span className="absolute top-3 left-3 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-fg tabular-nums">
                            {fabricPrice(f, t)}
                          </span>
                        </div>
                        <p className="mt-3 font-semibold">{f.name}</p>
                        {f.description && <p className="mt-1 max-w-[36ch] text-sm text-fg-muted">{f.description}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- Collar types ---------- */}
      <section id="collars" aria-labelledby="collars-title" className={showPrices ? "flow-tint" : undefined}>
        <div className={`${wrap} ${inner}`}>
          <SectionTitle id="collars-title" title={t.guide.collarTypes} intro={t.guide.collarsIntro} />

          <div className="mt-12">
            {COLLAR_FAMILIES.map((family) => {
              const collars = guide.collars.filter((c) => c.family === family.id);
              if (collars.length === 0) return null;
              return (
                <div key={family.id} className="grid gap-6 border-t border-fg/10 py-10 lg:grid-cols-12 lg:gap-16">
                  <h3 className="reveal font-semibold lg:col-span-3">
                    {t.guide.families[family.id]} <span className="font-normal text-fg-subtle tabular-nums">{collars.length}</span>
                  </h3>
                  <ul className="stagger-grid grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:col-span-9 lg:grid-cols-4">
                    {collars.map((c) => (
                      <li key={c.id}>
                        <div className="relative grid aspect-square place-items-center overflow-hidden rounded-[1.25rem] bg-surface text-fg">
                          <CollarPicture collar={c} alt={t.guide.collarAlt(c.name)} />
                          {c.is_new && (
                            <span className="absolute top-3 left-3 rounded-full bg-fg px-2.5 py-1 text-xs font-semibold text-white">{t.guide.newBadge}</span>
                          )}
                        </div>
                        <p className="mt-3 font-semibold">{c.name}</p>
                        <p className="mt-0.5 text-sm text-fg-subtle tabular-nums">{c.code}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- Closing: ask about sizes ---------- */}
      {hasWhatsApp && (
        <section>
          <div className={`${wrap} ${inner} grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-16`}>
            <div className="reveal lg:col-span-7">
              <h2 className="text-h1 reveal-wipe">{t.guide.notSureTitle}</h2>
              <p className="mt-4 max-w-[44ch] text-lg text-fg-muted">
                {t.guide.notSureText}
              </p>
            </div>
            <div className="reveal lg:col-span-5 lg:flex lg:justify-end">
              <AskAboutSizes whatsappNumber={settings.whatsapp_number} brandName={settings.brand_name} />
            </div>
          </div>
        </section>
      )}
    </PageTransition>
  );
}

/** "Included", "+RM4" or "Price on WhatsApp" */
function fabricPrice(f: GuideFabricView, t: Dictionary) {
  if (f.price_mode === "included") return t.guide.included;
  if (f.price_mode === "upgrade" && f.upgrade_price !== null) return `+${rm(f.upgrade_price)}`;
  return t.guide.priceOnWhatsApp;
}

/** One line of the fabric prices: "Upgrades — Diamond +RM4, Lycra +RM13" (left out when empty) */
function FabricPriceRow({ label, fabrics }: { label: string; fabrics: GuideFabricView[] }) {
  if (fabrics.length === 0) return null;
  return (
    <div className="grid gap-1 border-t border-fg/10 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
      <dt className="text-sm text-fg-subtle">{label}</dt>
      <dd>
        {fabrics.map((f, i) => (
          <span key={f.id}>
            {i > 0 && ", "}
            {f.name}
            {f.price_mode === "upgrade" && f.upgrade_price !== null && (
              <span className="font-semibold tabular-nums"> +{rm(f.upgrade_price)}</span>
            )}
          </span>
        ))}
      </dd>
    </div>
  );
}

/** An uploaded photo, else the collar's line drawing, else its code (a new collar before its photo) */
function CollarPicture({ collar, alt }: { collar: GuideCollarView; alt: string }) {
  if (collar.photo) {
    return <Image src={collar.photo} alt={alt} fill sizes="(min-width: 1024px) 18vw, (min-width: 640px) 33vw, 50vw" className="object-cover" />;
  }
  if (hasCollarArt(collar.code)) return <CollarArt code={collar.code} className="w-[72%]" />;
  return (
    <span aria-hidden="true" className="font-display text-4xl text-fg-subtle">
      {collar.code}
    </span>
  );
}
