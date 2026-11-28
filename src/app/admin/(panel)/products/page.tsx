import Image from "next/image";
import Link from "next/link";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { ToggleSwitch } from "@/components/admin/ToggleSwitch";
import { JerseyIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/auth";
import { categoryPath, childrenOf, topLevel, withChildren } from "@/lib/categories";
import type { Category, Product } from "@/lib/types";
import { imageUrl } from "@/lib/utils";
import { deleteProduct, toggleProduct } from "../../actions";

export const metadata = { title: "Products" };

/** Rows per page: the list stays quick with hundreds of products */
const PER_PAGE = 50;

type Row = Pick<Product, "id" | "name" | "images" | "category_id" | "is_active" | "is_featured">;

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; category?: string; q?: string; page?: string }>;
}) {
  const { saved, category, q, page } = await searchParams;
  const { supabase } = await requireAdmin();
  const search = q?.trim() ?? "";
  const pageNo = Math.max(1, Number(page) || 1);

  const { data: catData } = await supabase.from("categories").select("*").order("sort_order").order("name");
  const categories = ((catData ?? []) as Category[]).map((c) => ({ ...c, parent_id: c.parent_id ?? null }));

  // Only the columns the list shows, one page at a time; a main category includes its sub-categories
  let query = supabase
    .from("products")
    .select("id, name, images, category_id, is_active, is_featured", { count: "exact" })
    .order("sort_order")
    .order("created_at", { ascending: false })
    .range((pageNo - 1) * PER_PAGE, pageNo * PER_PAGE - 1);
  if (category === "none") query = query.is("category_id", null);
  else if (category) query = query.in("category_id", withChildren(categories, category));
  if (search) query = query.ilike("name", `%${search.replace(/[%_]/g, "")}%`);
  const { data, count } = await query;
  const products = (data ?? []) as Row[];
  const total = count ?? products.length;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  // Filter chips: main categories, then the chosen one's sub-categories on a second row
  const active = categories.find((c) => c.id === category);
  const activeMain = active?.parent_id ? categories.find((c) => c.id === active.parent_id) : active;
  const subs = activeMain ? childrenOf(categories, activeMain.id) : [];
  const href = (params: { category?: string; q?: string; page?: number }) => {
    const sp = new URLSearchParams();
    if (params.category) sp.set("category", params.category);
    if (params.q) sp.set("q", params.q);
    if (params.page && params.page > 1) sp.set("page", String(params.page));
    return sp.size ? `/admin/products?${sp}` : "/admin/products";
  };
  const chip = (on: boolean) =>
    `rounded-full px-3.5 py-1.5 text-sm transition ${on ? "bg-blue text-white" : "border border-line text-muted hover:text-text"}`;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-black tracking-wide uppercase">Products</h1>
          <p className="mt-1 text-sm text-muted">
            {total} item(s){search && <> matching &ldquo;{search}&rdquo;</>}
          </p>
        </div>
        <Link href="/admin/products/new" className="cut bg-blue px-5 py-2.5 font-semibold text-white hover:bg-cyan hover:text-ink">
          + Add product
        </Link>
      </div>

      {saved && (
        <p role="status" className="mt-5 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-4 py-2.5 text-sm text-emerald-700">
          Product saved. It&apos;s live on the website.
        </p>
      )}

      {/* Search by name (a plain form, so it works without waiting for scripts) */}
      <form action="/admin/products" className="mt-6 flex flex-wrap gap-2">
        {category && <input type="hidden" name="category" value={category} />}
        <label htmlFor="product-search" className="sr-only">Search products by name</label>
        <input id="product-search" name="q" type="search" defaultValue={search} placeholder="Search by name or code, e.g. A149" className="input max-w-sm flex-1" />
        <button type="submit" className="cut bg-blue px-5 py-2.5 font-semibold text-white hover:bg-cyan hover:text-ink">Search</button>
        {search && (
          <Link href={href({ category })} className="self-center text-sm text-muted hover:text-text">Clear</Link>
        )}
      </form>

      <nav aria-label="Filter by category" className="mt-4 flex flex-wrap gap-2">
        {[{ id: "", name: "All" }, ...topLevel(categories), { id: "none", name: "No category" }].map((c) => {
          const on = c.id ? (activeMain?.id ?? category) === c.id : !category;
          return (
            <Link key={c.id || "all"} href={href({ category: c.id, q: search })} aria-current={on ? "page" : undefined} className={chip(on)}>
              {c.name}
            </Link>
          );
        })}
      </nav>
      {activeMain && subs.length > 0 && (
        <nav aria-label={`Filter ${activeMain.name} by sub-category`} className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted">In {activeMain.name}:</span>
          <Link href={href({ category: activeMain.id, q: search })} aria-current={category === activeMain.id ? "page" : undefined} className={chip(category === activeMain.id)}>
            All {activeMain.name}
          </Link>
          {subs.map((s) => (
            <Link key={s.id} href={href({ category: s.id, q: search })} aria-current={category === s.id ? "page" : undefined} className={chip(category === s.id)}>
              {s.name}
            </Link>
          ))}
        </nav>
      )}

      <div className="mt-6 overflow-hidden rounded-xl border border-line">
        {products.length === 0 ? (
          <div className="p-10 text-center text-muted">
            {search || category ? (
              <>
                No products match.{" "}
                <Link href="/admin/products" className="font-semibold text-cyan hover:underline">Show all</Link>
              </>
            ) : (
              <>
                No products yet.{" "}
                <Link href="/admin/products/new" className="font-semibold text-cyan hover:underline">Add the first one</Link>
              </>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {products.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-4 bg-panel p-4 sm:flex-nowrap">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-panel-2">
                  {p.images?.[0] ? (
                    <Image src={imageUrl(p.images[0])} alt="" fill sizes="56px" className="object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center text-line"><JerseyIcon className="h-8 w-8" /></div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <Link href={`/admin/products/${p.id}`} className="font-semibold hover:text-cyan">{p.name}</Link>
                  <p className="text-sm text-muted">{categoryPath(categories, p.category_id) ?? "No category"}</p>
                </div>

                <div className="flex items-center gap-5">
                  <ToggleSwitch label="Show" checked={p.is_active} action={toggleProduct.bind(null, p.id, "is_active", !p.is_active)} />
                  <ToggleSwitch label="Best seller" checked={p.is_featured} action={toggleProduct.bind(null, p.id, "is_featured", !p.is_featured)} />
                  <Link href={`/admin/products/${p.id}`} className="text-sm font-medium text-cyan hover:underline">Edit</Link>
                  <ConfirmDelete action={deleteProduct.bind(null, p.id)} message={`Delete "${p.name}"? Its photos will be deleted too.`} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Pages: the list loads 50 at a time */}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {pageNo > 1 ? (
            <Link href={href({ category, q: search, page: pageNo - 1 })} rel="prev" className={chip(false)}>← Previous</Link>
          ) : (
            <span aria-hidden="true" className="rounded-full border border-line px-3.5 py-1.5 text-sm text-muted opacity-40">← Previous</span>
          )}
          <p className="text-sm text-muted tabular-nums">
            Page {pageNo} of {pages} · {(pageNo - 1) * PER_PAGE + 1}–{Math.min(pageNo * PER_PAGE, total)} of {total}
          </p>
          {pageNo < pages ? (
            <Link href={href({ category, q: search, page: pageNo + 1 })} rel="next" className={chip(false)}>Next →</Link>
          ) : (
            <span aria-hidden="true" className="rounded-full border border-line px-3.5 py-1.5 text-sm text-muted opacity-40">Next →</span>
          )}
        </nav>
      )}
    </div>
  );
}
