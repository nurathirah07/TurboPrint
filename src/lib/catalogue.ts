import { withChildren } from "./categories";

type Cat = { id: string; name: string; slug: string; parent_id?: string | null };

/** What a catalogue view is: a category (its series included; "" = all) and a search ("" = none) */
export type CatalogueView = { category: string; query: string };

/**
 * The designs one catalogue view shows, in catalogue order (DESIGN.md, Revision 26). The catalogue
 * and the design page's previous / next both use it, so "next" is always the card that came next
 * in the list the visitor was browsing. A search matches the design's name, its category or the
 * category above it.
 */
export function designsInView<T>(
  items: T[],
  categories: Cat[],
  view: CatalogueView,
  read: { categoryId: (item: T) => string | null | undefined; name: (item: T) => string },
): T[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const active = view.category ? categories.find((c) => c.slug === view.category) : undefined;
  const allowed = active ? new Set(withChildren(categories, active.id)) : null;
  const q = view.query.trim().toLowerCase();
  return items.filter((item) => {
    const id = read.categoryId(item);
    if (allowed && !(id && allowed.has(id))) return false;
    if (!q) return true;
    const c = id ? byId.get(id) : undefined;
    const parent = c?.parent_id ? byId.get(c.parent_id) : undefined;
    return [read.name(item), c?.name, parent?.name].some((t) => t?.toLowerCase().includes(q));
  });
}

/** The address part that tells a design page which list the visitor came from ("from=all" for every design) */
export function viewQuery(view: CatalogueView) {
  const params = new URLSearchParams({ from: view.category || "all" });
  if (view.query.trim()) params.set("q", view.query.trim());
  return params.toString();
}
