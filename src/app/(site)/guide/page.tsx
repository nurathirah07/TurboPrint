import type { Metadata } from "next";
import Image from "next/image";
import { ArrowIcon } from "@/components/icons";
import { AskAboutSizes } from "@/components/site/AskAboutSizes";
import { CollarArt } from "@/components/site/CollarArt";
import { PageTransition } from "@/components/site/PageTransition";
import { SectionTitle } from "@/components/site/SectionTitle";
import { SizeGuide } from "@/components/site/SizeGuide";
import { getSettings } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/server";
import { COLLARS, COLLAR_FAMILIES, CUTS, AGES, FABRICS, FABRIC_FAMILIES, fabricImage, parseChoice } from "@/lib/guide";
import { normalizePhone } from "@/lib/utils";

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
  const [params, settings, t] = await Promise.all([searchParams, getSettings(), getDictionary()]);
  const hasWhatsApp = !!normalizePhone(settings.whatsapp_number);

  const index = [
    { href: "#sizes", name: t.guide.sizeCharts, count: t.guide.chartCount(CUTS.length * AGES.length) },
    { href: "#fabrics", name: t.guide.fabrics, count: t.guide.fabricCount(FABRICS.length) },
    { href: "#collars", name: t.guide.collarTypes, count: t.guide.styleCount(COLLARS.length) },
  ];

  return (
    <PageTransition>
      {/* ---------- Header: title, one line, and what's on the page ---------- */}
      <header className={`${wrap} grid gap-10 pt-14 pb-16 lg:grid-cols-12 lg:items-end lg:gap-16 lg:pt-20 lg:pb-24`}>
        <div className="lg:col-span-7">
          <h1 className="text-display enter-rise">{t.guide.title}</h1>
          <p className="mt-5 max-w-[52ch] text-lg text-fg-muted">
            {t.guide.intro(FABRICS.length, COLLARS.length)}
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

      {/* ---------- Size charts ---------- */}
      <section id="sizes" aria-labelledby="sizes-title">
        <div className={`${wrap} ${inner}`}>
          <SectionTitle id="sizes-title" title={t.guide.sizeCharts} intro={t.guide.sizesIntro} />
          <SizeGuide initial={parseChoice(params)} />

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

      {/* ---------- Fabrics (DESIGN.md, Revision 14): grouped by feel, laid out exactly like the collars
          below (group name and count on the left, a 4-column grid on the right), so the two
          sections share one column system ---------- */}
      <section id="fabrics" aria-labelledby="fabrics-title" className="flow-tint">
        <div className={`${wrap} ${inner}`}>
          <SectionTitle id="fabrics-title" title={t.guide.fabrics} intro={t.guide.fabricsIntro} />

          <div className="mt-12">
            {FABRIC_FAMILIES.map((family) => {
              const fabrics = FABRICS.filter((f) => f.family === family.id);
              return (
                <div key={family.id} className="grid gap-6 border-t border-fg/10 py-10 lg:grid-cols-12 lg:gap-16">
                  <h3 className="reveal font-semibold lg:col-span-3">
                    {t.guide.fabricFamilies[family.id]} <span className="font-normal text-fg-subtle tabular-nums">{fabrics.length}</span>
                  </h3>
                  <ul className="stagger-grid grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:col-span-9 lg:grid-cols-4">
                    {fabrics.map((f) => (
                      <li key={f.id}>
                        <div className="relative aspect-square overflow-hidden rounded-[1.25rem] bg-surface">
                          <Image
                            src={fabricImage(f.id)}
                            alt={t.guide.fabricAlt(f.name)}
                            fill
                            sizes="(min-width: 1024px) 18vw, (min-width: 640px) 33vw, 50vw"
                            className="object-cover"
                          />
                        </div>
                        <p className="mt-3 font-semibold">{f.name}</p>
                        <p className="mt-1 max-w-[36ch] text-sm text-fg-muted">{t.guide.fabricText[f.id]}</p>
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
      <section id="collars" aria-labelledby="collars-title">
        <div className={`${wrap} ${inner}`}>
          <SectionTitle id="collars-title" title={t.guide.collarTypes} intro={t.guide.collarsIntro} />

          <div className="mt-12">
            {COLLAR_FAMILIES.map((family) => {
              const collars = COLLARS.filter((c) => c.family === family.id);
              return (
                <div key={family.id} className="grid gap-6 border-t border-fg/10 py-10 lg:grid-cols-12 lg:gap-16">
                  <h3 className="reveal font-semibold lg:col-span-3">
                    {t.guide.families[family.id]} <span className="font-normal text-fg-subtle tabular-nums">{collars.length}</span>
                  </h3>
                  <ul className="stagger-grid grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:col-span-9 lg:grid-cols-4">
                    {collars.map((c) => (
                      <li key={c.code}>
                        <div className="relative grid aspect-square place-items-center rounded-[1.25rem] bg-surface text-fg">
                          {c.isNew && (
                            <span className="absolute top-3 left-3 rounded-full bg-fg px-2.5 py-1 text-xs font-semibold text-white">{t.guide.newBadge}</span>
                          )}
                          <CollarArt code={c.code} className="w-[72%]" />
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
