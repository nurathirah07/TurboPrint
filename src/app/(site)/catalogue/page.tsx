import type { Metadata } from "next";
import { CatalogueBrowser } from "@/components/site/CatalogueBrowser";
import { PageTransition } from "@/components/site/PageTransition";
import { getCatalogue, getCategories, getSettings } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/server";
import type { ProductSummary } from "@/lib/types";
import { orderMessage, whatsappLink } from "@/lib/utils";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ category?: string }> }): Promise<Metadata> {
  const [t, { category }] = await Promise.all([getDictionary(), searchParams]);
  // A category is its own page for search engines; a search or paging is not
  return { title: t.meta.catalogue, alternates: { canonical: category ? `/catalogue?category=${encodeURIComponent(category)}` : "/catalogue" } };
}

export default async function CataloguePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const [{ category, q }, categories, products, settings] = await Promise.all([
    searchParams,
    getCategories(),
    getCatalogue(),
    getSettings(),
  ]);

  // Send the browser only what a card needs (two photos, name, badge, category)
  const byId = new Map(categories.map((c) => [c.id, c]));
  const summaries: ProductSummary[] = products.map((p) => {
    const c = p.category_id ? byId.get(p.category_id) : undefined;
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      images: (p.images ?? []).slice(0, 2),
      badge: p.badge,
      category: c ? { id: c.id, name: c.name, slug: c.slug, parent_id: c.parent_id } : null,
    };
  });

  const waLink = whatsappLink(
    settings.whatsapp_number,
    orderMessage(`Hi ${settings.brand_name}! Saya mencari rekaan yang tiada dalam katalog.`),
  );

  return (
    <PageTransition>
      <CatalogueBrowser
        products={summaries}
        categories={categories.map(({ id, name, slug, parent_id }) => ({ id, name, slug, parent_id }))}
        initialCategory={category && categories.some((c) => c.slug === category) ? category : ""}
        initialQuery={q?.trim() ?? ""}
        waLink={waLink}
      />
    </PageTransition>
  );
}
