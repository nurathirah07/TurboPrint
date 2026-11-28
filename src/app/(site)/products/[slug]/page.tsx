import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { FlowLink } from "@/components/site/FlowLink";
import { Gallery } from "@/components/site/Gallery";
import { OrderPanel } from "@/components/site/OrderPanel";
import { PageTransition } from "@/components/site/PageTransition";
import { ProductGrid } from "@/components/site/ProductCard";
import { SectionTitle } from "@/components/site/SectionTitle";
import { getCategories, getProductBySlug, getProducts, getSettings } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/server";
import { imageUrl, normalizePhone } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [product, t] = await Promise.all([getProductBySlug(slug), getDictionary()]);
  if (!product) return { title: t.meta.designNotFound };
  const description = product.description?.trim() || t.meta.designDescription(product.name);
  const cover = product.images?.[0];
  return {
    title: product.name,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    // Shared on WhatsApp or Facebook, the link shows this design's own photo
    openGraph: {
      type: "website",
      siteName: "TurboPrint",
      title: `${product.name} | TurboPrint`,
      description,
      ...(cover ? { images: [{ url: imageUrl(cover), alt: product.name }] } : {}),
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [product, settings, categories, t] = await Promise.all([getProductBySlug(slug), getSettings(), getCategories(), getDictionary()]);
  if (!product) notFound();

  const related = product.category_id
    ? await getProducts({ categoryId: product.category_id, excludeId: product.id, limit: 4 })
    : [];
  // A sub-category's parent goes first in the trail: Catalogue / Jerseys / Sport Series
  const parent = categories.find((c) => c.id === product.category?.parent_id);
  const trail = [parent, product.category].filter((c): c is NonNullable<typeof c> => !!c);
  const sizes = product.sizes?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];

  return (
    <PageTransition>
      <div className="mx-auto max-w-[1440px] px-5 pt-8 pb-8 md:px-8 xl:px-12">
        {/* Going "up" a level slides the page back, and returns the visitor to their place in the
            catalogue (`returning`, DESIGN.md, Revision 16) */}
        <nav aria-label={t.product.breadcrumb} className="text-sm text-fg-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <FlowLink href="/catalogue" returning className="underline-offset-4 hover:text-fg hover:underline">
                {t.product.catalogue}
              </FlowLink>
            </li>
            {trail.map((c) => (
              <Fragment key={c.id}>
                <li aria-hidden="true">/</li>
                <li>
                  <FlowLink
                    href={`/catalogue?category=${c.slug}`}
                    returning
                    className="underline-offset-4 hover:text-fg hover:underline"
                  >
                    {c.name}
                  </FlowLink>
                </li>
              </Fragment>
            ))}
          </ol>
        </nav>

        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <Gallery images={product.images ?? []} name={product.name} slug={product.slug} />
          </div>

          {/* Details stay in view beside the photos on large screens */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <div className="flex flex-wrap items-center gap-3">
                {product.badge && (
                  <span className="rounded-full bg-fg px-3 py-1 text-xs font-semibold text-white">{product.badge}</span>
                )}
                {product.category && <span className="text-sm text-fg-subtle">{product.category.name}</span>}
              </div>
              <h1 className="text-h1 enter-rise mt-4">{product.name}</h1>

              {product.description && (
                <p className="mt-6 max-w-[60ch] leading-relaxed whitespace-pre-line text-fg-muted">{product.description}</p>
              )}

              <OrderPanel
                productName={product.name}
                sizes={sizes}
                phone={normalizePhone(settings.whatsapp_number)}
                brandName={settings.brand_name}
              />
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-24 lg:mt-36">
            <SectionTitle title={t.product.related} />
            <div className="mt-10">
              <ProductGrid products={related} />
            </div>
          </section>
        )}
      </div>
    </PageTransition>
  );
}
