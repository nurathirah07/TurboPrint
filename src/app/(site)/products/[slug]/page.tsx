import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { DesignStepper, type Neighbour } from "@/components/site/DesignStepper";
import { FlowLink } from "@/components/site/FlowLink";
import { Gallery } from "@/components/site/Gallery";
import { OrderPanel } from "@/components/site/OrderPanel";
import { PageTransition } from "@/components/site/PageTransition";
import { ProductGrid } from "@/components/site/ProductCard";
import { SectionTitle } from "@/components/site/SectionTitle";
import { designsInView, viewQuery, type CatalogueView } from "@/lib/catalogue";
import { getCategories, getDesignOrder, getProductBySlug, getProducts, getSettings } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/server";
import { imageUrl, normalizePhone } from "@/lib/utils";

type Props = {
  params: Promise<{ slug: string }>;
  // The list the visitor came from (catalogue cards add it): a category slug or "all", and their search
  searchParams: Promise<{ from?: string; q?: string }>;
};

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

export default async function ProductPage({ params, searchParams }: Props) {
  const [{ slug }, { from, q }] = await Promise.all([params, searchParams]);
  const [product, settings, categories, t, order] = await Promise.all([
    getProductBySlug(slug),
    getSettings(),
    getCategories(),
    getDictionary(),
    getDesignOrder(),
  ]);
  if (!product) notFound();

  // ---------- Previous / next (DESIGN.md, Revision 26) ----------
  // Through the list the visitor was browsing in the catalogue (its category and search, in the
  // catalogue's order). Arriving any other way (the home page, a shared link, a search engine),
  // or if this design isn't in that list, through the design's own series.
  const read = { categoryId: (d: (typeof order)[number]) => d.category_id, name: (d: (typeof order)[number]) => d.name };
  const ownView: CatalogueView = { category: product.category?.slug ?? "", query: "" };
  const askedView: CatalogueView | null =
    from !== undefined || q !== undefined ? { category: from && from !== "all" ? from : "", query: q?.trim() ?? "" } : null;
  let view = askedView ?? ownView;
  let list = designsInView(order, categories, view, read);
  let at = list.findIndex((d) => d.slug === product.slug);
  if (at < 0 && askedView) {
    view = ownView;
    list = designsInView(order, categories, view, read);
    at = list.findIndex((d) => d.slug === product.slug);
  }
  // Only a list other than the design's own series is carried along in the address
  const carry = view === askedView ? `?${viewQuery(view)}` : "";
  const neighbour = (i: number): Neighbour => {
    const d = list[i];
    return d ? { href: `/products/${d.slug}${carry}`, name: d.name, cover: d.images?.[0] ? imageUrl(d.images[0]) : null } : null;
  };
  const viewCategory = categories.find((c) => c.slug === view.category)?.name;
  const listName = view.query
    ? viewCategory
      ? t.product.searchIn(view.query, viewCategory)
      : t.product.searchAll(view.query)
    : (viewCategory ?? t.product.allDesigns);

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
              {/* The series (and badge) on the left; previous / next on the right, beside the design's name */}
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 flex-wrap items-center gap-3">
                  {product.badge && (
                    <span className="rounded-full bg-fg px-3 py-1 text-xs font-semibold text-white">{product.badge}</span>
                  )}
                  {product.category && <span className="text-sm text-fg-subtle">{product.category.name}</span>}
                </div>
                {at >= 0 && list.length > 1 && (
                  <DesignStepper
                    slug={product.slug}
                    previous={neighbour(at - 1)}
                    next={neighbour(at + 1)}
                    position={at + 1}
                    total={list.length}
                    list={listName}
                  />
                )}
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
