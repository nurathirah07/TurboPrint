import "server-only";
import { cache } from "react";
import { getLocale } from "./i18n/server";
import type { Locale } from "./i18n/locales";
import { createClient } from "./supabase/server";
import {
  DEFAULT_SETTINGS,
  DEFAULT_SETTINGS_MS,
  LOCALIZED_SETTINGS,
  type Category,
  type Faq,
  type Media,
  type CustomerQuote,
  type Product,
  type Settings,
  type Testimonial,
} from "./types";

/*
 * The public website's data. Everything here is in the visitor's language (DESIGN.md, Revision 13):
 * the owner's text has a Bahasa Melayu version beside the English one (columns ending in _ms,
 * typed in Admin), and an empty Malay box falls back to the English. Admin reads its own rows
 * and never goes through these, so it always edits both versions as stored.
 */

// categories(*) rather than named columns: it includes parent_id and name_ms once their
// migrations have run, and still works before they have
const PRODUCT_FIELDS = "*, category:categories(*)";

const filled = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";

/** The Malay text on a Malay page when the owner filled it in; otherwise the English */
const pick = <T extends string | null>(locale: Locale, english: T, malay: string | null | undefined): T | string =>
  locale === "ms" && filled(malay) ? malay : english;

function localizeProduct(p: Product, locale: Locale): Product {
  if (locale === "en") return p;
  return {
    ...p,
    description: pick(locale, p.description, p.description_ms),
    badge: pick(locale, p.badge, p.badge_ms),
    category: p.category ? { ...p.category, name: pick(locale, p.category.name, p.category.name_ms) } : p.category,
  };
}

export const getSettings = cache(async (): Promise<Settings> => {
  const [supabase, locale] = await Promise.all([createClient(), getLocale()]);
  const { data } = await supabase.from("settings").select("*").eq("id", 1).maybeSingle();
  const row: Record<string, unknown> = data ?? {};
  // Fall back to defaults for any empty field (or a column the database doesn't have yet)
  const settings = Object.fromEntries(
    Object.entries(DEFAULT_SETTINGS).map(([key, fallback]) => [key, filled(row[key]) ? row[key] : fallback]),
  ) as Settings;
  if (locale === "ms") {
    for (const key of LOCALIZED_SETTINGS) {
      const malay = row[`${key}_ms`];
      if (filled(malay)) settings[key] = malay;
      // Nothing typed in either language: the built-in Malay default, not the English one
      else if (!filled(row[key])) settings[key] = DEFAULT_SETTINGS_MS[key] ?? settings[key];
    }
  }
  return settings;
});

/** Every category, sub-categories included (see lib/categories.ts), in display order */
export const getCategories = cache(async (): Promise<Category[]> => {
  const [supabase, locale] = await Promise.all([createClient(), getLocale()]);
  const { data } = await supabase.from("categories").select("*").order("sort_order").order("name");
  return ((data ?? []) as Category[]).map(({ id, name, slug, sort_order, parent_id, name_ms }) => ({
    id,
    name: pick(locale, name, name_ms),
    slug,
    sort_order,
    parent_id: parent_id ?? null,
  }));
});

/**
 * Every design showing, in catalogue order (the same order as getCatalogue), with only what the
 * design page's previous / next needs: where it is, its name, its photo and its category
 * (DESIGN.md, Revision 26).
 */
export const getDesignOrder = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("id, slug, name, images, category_id")
    .eq("is_active", true)
    .order("sort_order")
    .order("created_at", { ascending: false });
  return (data ?? []) as Pick<Product, "id" | "slug" | "name" | "images" | "category_id">[];
});

/**
 * The categories visitors can usefully pick: those with at least one design showing. A category
 * counts its sub-categories' designs too. An empty one stays hidden until designs are added to it.
 */
export const getStockedCategories = cache(async (): Promise<Category[]> => {
  const [supabase, categories] = await Promise.all([createClient(), getCategories()]);
  const { data } = await supabase.from("products").select("category_id").eq("is_active", true);
  const stocked = new Set((data ?? []).map((r: { category_id: string | null }) => r.category_id).filter((id): id is string => !!id));
  for (const c of categories) if (c.parent_id && stocked.has(c.id)) stocked.add(c.parent_id);
  return categories.filter((c) => stocked.has(c.id));
});

/**
 * Just what a catalogue card needs, for every switched-on product: no descriptions or sizes,
 * and the category is looked up from the category list instead of being repeated per product.
 */
export async function getCatalogue() {
  const [supabase, locale] = await Promise.all([createClient(), getLocale()]);
  // "*" rather than named columns, so badge_ms is included once its migration has run
  const { data } = await supabase
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("sort_order")
    .order("created_at", { ascending: false });
  return ((data ?? []) as Product[]).map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    images: p.images,
    badge: pick(locale, p.badge, p.badge_ms),
    category_id: p.category_id,
  }));
}

/**
 * The home page's moving row: up to 8 best sellers, or the first 8 designs when none is marked.
 * Reads 8 rows, not the whole catalogue.
 */
export async function getShowcase(): Promise<{ products: Product[]; featured: boolean }> {
  const [supabase, locale] = await Promise.all([createClient(), getLocale()]);
  const query = () =>
    supabase.from("products").select(PRODUCT_FIELDS).eq("is_active", true).order("sort_order").order("created_at", { ascending: false }).limit(8);
  const { data: featured } = await query().eq("is_featured", true);
  if (featured?.length) return { products: (featured as unknown as Product[]).map((p) => localizeProduct(p, locale)), featured: true };
  const { data } = await query();
  return { products: ((data as unknown as Product[]) ?? []).map((p) => localizeProduct(p, locale)), featured: false };
}

type ProductQuery = {
  categorySlug?: string;
  search?: string;
  featured?: boolean;
  limit?: number;
  excludeId?: string;
  categoryId?: string;
};

/** Products shown on the public site (active only). */
export async function getProducts(opts: ProductQuery = {}): Promise<Product[]> {
  const [supabase, locale] = await Promise.all([createClient(), getLocale()]);
  let query = supabase
    .from("products")
    .select(opts.categorySlug ? "*, category:categories!inner(*)" : PRODUCT_FIELDS)
    .eq("is_active", true)
    .order("sort_order")
    .order("created_at", { ascending: false });

  if (opts.categorySlug) query = query.eq("category.slug", opts.categorySlug);
  if (opts.categoryId) query = query.eq("category_id", opts.categoryId);
  if (opts.featured) query = query.eq("is_featured", true);
  if (opts.excludeId) query = query.neq("id", opts.excludeId);
  if (opts.search) query = query.ilike("name", `%${opts.search.replace(/[%_]/g, "")}%`);
  if (opts.limit) query = query.limit(opts.limit);

  const { data } = await query;
  return ((data as unknown as Product[]) ?? []).map((p) => localizeProduct(p, locale));
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const [supabase, locale] = await Promise.all([createClient(), getLocale()]);
  const { data } = await supabase
    .from("products")
    .select(PRODUCT_FIELDS)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  return data ? localizeProduct(data as Product, locale) : null;
}

/** Customer feedback or team photos that are switched on. Empty if the table isn't set up yet. */
export async function getMedia(kind: Media["kind"]): Promise<Media[]> {
  const [supabase, locale] = await Promise.all([createClient(), getLocale()]);
  const { data, error } = await supabase
    .from("media")
    .select("*")
    .eq("kind", kind)
    .eq("is_active", true)
    .order("sort_order")
    .order("created_at");
  if (error) return [];
  return ((data as Media[]) ?? []).map((m) => ({ ...m, caption: pick(locale, m.caption, m.caption_ms) }));
}

/** FAQs that are switched on. Empty if the table isn't set up yet. */
export async function getFaqs(): Promise<Faq[]> {
  const [supabase, locale] = await Promise.all([createClient(), getLocale()]);
  const { data, error } = await supabase
    .from("faqs")
    .select("*")
    .eq("is_active", true)
    .order("sort_order")
    .order("created_at");
  if (error) return [];
  return ((data as Faq[]) ?? []).map((f) => ({ ...f, question: pick(locale, f.question, f.question_ms), answer: pick(locale, f.answer, f.answer_ms) }));
}

/**
 * Customer feedback in their own words (Admin > Feedback), in the visitor's language: their words
 * in that language, else in the other one. Empty if the table isn't set up yet.
 */
export async function getTestimonials(): Promise<CustomerQuote[]> {
  const [supabase, locale] = await Promise.all([createClient(), getLocale()]);
  const { data, error } = await supabase
    .from("testimonials")
    .select("*")
    .eq("is_active", true)
    .order("sort_order")
    .order("created_at");
  if (error) return [];
  return ((data as Testimonial[]) ?? []).flatMap((t) => {
    const ms = filled(t.quote_ms) ? t.quote_ms : null;
    const en = filled(t.quote) ? t.quote : null;
    const [quote, lang] = locale === "ms" ? (ms ? [ms, "ms" as const] : [en, "en" as const]) : en ? [en, "en" as const] : [ms, "ms" as const];
    if (!quote) return [];
    return [{ id: t.id, name: t.name, detail: pick(locale, t.detail, t.detail_ms), quote, lang }];
  });
}
