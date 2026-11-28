import type { Category } from "./types";

/**
 * Categories are one level deep: a top-level category (Jerseys) can hold sub-categories
 * (Sport Series, Batch Series, Batik Series). These helpers work on the full list, in display order.
 */
type Cat = Pick<Category, "id" | "name" | "slug"> & { parent_id?: string | null };

/** Categories with no parent, in the order given */
export const topLevel = <T extends Cat>(categories: T[]) => categories.filter((c) => !c.parent_id);

/** The sub-categories of one category, in the order given */
export const childrenOf = <T extends Cat>(categories: T[], id: string) => categories.filter((c) => c.parent_id === id);

/** A category's id plus its sub-categories' ids: choosing "Jerseys" shows every series too */
export function withChildren<T extends Cat>(categories: T[], id: string) {
  return [id, ...childrenOf(categories, id).map((c) => c.id)];
}

/** "Jerseys › Sport Series" for a sub-category, just "Jerseys" for a top-level one */
export function categoryPath<T extends Cat>(categories: T[], id: string | null | undefined) {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const c = id ? byId.get(id) : undefined;
  if (!c) return null;
  const parent = c.parent_id ? byId.get(c.parent_id) : undefined;
  return parent ? `${parent.name} › ${c.name}` : c.name;
}

/** Top-level categories, each followed by its sub-categories: the order for lists and pickers */
export function asTree<T extends Cat>(categories: T[]) {
  return topLevel(categories).flatMap((c) => [c, ...childrenOf(categories, c.id)]);
}
