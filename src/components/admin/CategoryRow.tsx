"use client";

import { useCallback, useState } from "react";
import { deleteCategory } from "@/app/admin/actions";
import type { Category } from "@/lib/types";
import { CategoryForm } from "./CategoryForm";
import { ConfirmDelete } from "./ConfirmDelete";

/**
 * One category in the list. Sub-categories sit indented under their main category, with a rail
 * on the left; a main category's count includes its sub-categories' products.
 */
export function CategoryRow({
  category,
  productCount,
  subCount,
  parents,
}: {
  category: Category;
  productCount: number;
  /** How many sub-categories it has (main categories only) */
  subCount: number;
  parents: Pick<Category, "id" | "name">[];
}) {
  const [editing, setEditing] = useState(false);
  const done = useCallback(() => setEditing(false), []);
  const isSub = !!category.parent_id;
  const indent = isSub ? "pl-10 sm:pl-12" : "";

  if (editing) {
    return (
      <li className={`bg-panel p-4 ${indent}`}>
        <CategoryForm category={category} parents={parents} hasChildren={subCount > 0} onDone={done} />
        <button type="button" onClick={done} className="mt-2 text-sm text-muted hover:text-text">Cancel</button>
      </li>
    );
  }

  const deleteMessage = subCount
    ? `Delete "${category.name}"? Its ${subCount} sub-categories become main categories, and its own products become "No category".`
    : productCount
      ? `Its ${productCount} product(s) will become "No category".`
      : `Delete "${category.name}"?`;

  return (
    <li className={`relative flex flex-wrap items-center gap-4 bg-panel p-4 ${indent}`}>
      {/* The rail that ties a sub-category to the main category above it */}
      {isSub && <span aria-hidden="true" className="absolute top-0 bottom-0 left-6 w-px bg-line sm:left-7" />}
      <div className="flex-1">
        <p className="font-semibold">
          {isSub && <span className="sr-only">Sub-category: </span>}
          {category.name}
          {/* Its name on the Bahasa Melayu website, when one is set */}
          {category.name_ms && (
            <span lang="ms" className="ml-2 font-normal text-muted">
              {category.name_ms}
            </span>
          )}
        </p>
        <p className="text-sm text-muted">
          {productCount} product(s)
          {subCount > 0 && ` in ${subCount} sub-categories`} · order {category.sort_order}
        </p>
      </div>
      <button type="button" onClick={() => setEditing(true)} className="text-sm font-medium text-cyan hover:underline">Edit</button>
      <ConfirmDelete action={deleteCategory.bind(null, category.id)} message={deleteMessage} />
    </li>
  );
}
