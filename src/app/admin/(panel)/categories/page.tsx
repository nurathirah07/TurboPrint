import { CategoryForm } from "@/components/admin/CategoryForm";
import { CategoryRow } from "@/components/admin/CategoryRow";
import { requireAdmin } from "@/lib/auth";
import { asTree, childrenOf, topLevel, withChildren } from "@/lib/categories";
import type { Category } from "@/lib/types";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const { supabase } = await requireAdmin();
  const [{ data }, { data: products }] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order").order("name"),
    supabase.from("products").select("category_id"),
  ]);
  const categories = ((data ?? []) as Category[]).map((c) => ({ ...c, parent_id: c.parent_id ?? null }));

  const own = new Map<string, number>();
  (products ?? []).forEach((p) => {
    if (p.category_id) own.set(p.category_id, (own.get(p.category_id) ?? 0) + 1);
  });
  // A main category's count includes its sub-categories
  const count = (id: string) => withChildren(categories, id).reduce((n, cid) => n + (own.get(cid) ?? 0), 0);
  // Only what the form needs: the main categories it can sit under
  const mains = topLevel(categories).map(({ id, name }) => ({ id, name }));

  return (
    <div>
      <h1 className="font-display text-2xl font-black tracking-wide uppercase">Categories</h1>
      <p className="mt-1 text-sm text-muted">
        Categories group products on the website, e.g. Jerseys, Caps, Hoodies. New ones show up as filters automatically.
        To split one into series, add a category and choose what it sits under (e.g. Sport Series under Jerseys).
      </p>

      <div className="mt-8 rounded-xl border border-line bg-panel p-5">
        <CategoryForm parents={mains} />
      </div>

      {/* Main categories, each followed by its sub-categories */}
      <ul className="mt-6 divide-y divide-line overflow-hidden rounded-xl border border-line">
        {asTree(categories).map((c) => (
          <CategoryRow
            key={c.id}
            category={c}
            productCount={count(c.id)}
            subCount={c.parent_id ? 0 : childrenOf(categories, c.id).length}
            parents={mains.filter((m) => m.id !== c.id)}
          />
        ))}
        {!categories.length && <li className="bg-panel p-8 text-center text-muted">No categories yet.</li>}
      </ul>
    </div>
  );
}
