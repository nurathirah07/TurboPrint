"use client";

import { useActionState, useEffect, useRef } from "react";
import { saveCategory } from "@/app/admin/actions";
import type { Category } from "@/lib/types";

/**
 * Add a new category, or rename / reorder / move an existing one.
 * "Sits under" makes it a sub-category of a main category (one level deep, e.g. Jerseys > Sport Series).
 */
export function CategoryForm({
  category,
  parents,
  hasChildren = false,
  onDone,
}: {
  category?: Category;
  /** Main categories it can sit under (not itself) */
  parents: Pick<Category, "id" | "name">[];
  /** A category with its own sub-categories stays a main category */
  hasChildren?: boolean;
  onDone?: () => void;
}) {
  const [state, action, pending] = useActionState(saveCategory, undefined);
  const form = useRef<HTMLFormElement>(null);
  const key = category?.id ?? "new";

  useEffect(() => {
    if (state?.success) {
      if (!category) form.current?.reset();
      onDone?.();
    }
  }, [state, category, onDone]);

  return (
    <form ref={form} action={action} className="flex flex-wrap items-end gap-3">
      {category && <input type="hidden" name="id" value={category.id} />}
      <div className="min-w-48 flex-1">
        <label className="label" htmlFor={`name-${key}`}>{category ? "Name" : "New category"}</label>
        <input id={`name-${key}`} name="name" required defaultValue={category?.name} placeholder="e.g. Caps, Hoodies, Sport Series" className="input" />
      </div>
      <div className="min-w-48 flex-1">
        {/* The name on the Bahasa Melayu website; empty = the English name */}
        <label className="label" htmlFor={`name-ms-${key}`}>Name in Bahasa Melayu</label>
        <input id={`name-ms-${key}`} name="name_ms" lang="ms" defaultValue={category?.name_ms ?? ""} placeholder="e.g. Topi, Siri Sukan" className="input" />
      </div>
      <div className="w-full sm:w-52">
        <label className="label" htmlFor={`parent-${key}`}>Sits under</label>
        {hasChildren ? (
          // It can't move while it has sub-categories
          <p id={`parent-${key}`} className="py-2.5 text-sm text-muted">Main category (has sub-categories)</p>
        ) : (
          <select id={`parent-${key}`} name="parent_id" defaultValue={category?.parent_id ?? ""} className="input">
            <option value="">Nothing (main category)</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        )}
      </div>
      <div className="w-24">
        <label className="label" htmlFor={`order-${key}`}>Order</label>
        <input id={`order-${key}`} name="sort_order" type="number" defaultValue={category?.sort_order ?? 0} className="input" />
      </div>
      <button type="submit" disabled={pending} className="cut bg-blue px-5 py-2.5 font-semibold text-white hover:bg-cyan hover:text-ink disabled:opacity-60">
        {pending ? "Saving…" : category ? "Save" : "Add"}
      </button>
      {state?.error && <p role="alert" className="w-full text-sm text-red-400">{state.error}</p>}
      {state?.success && !category && <p role="status" className="w-full text-sm text-emerald-700">{state.success}</p>}
    </form>
  );
}
