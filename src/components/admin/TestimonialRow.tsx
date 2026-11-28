"use client";

import { useCallback, useState } from "react";
import { deleteTestimonial } from "@/app/admin/actions";
import type { Testimonial } from "@/lib/types";
import { ConfirmDelete } from "./ConfirmDelete";
import { TestimonialForm } from "./TestimonialForm";

export function TestimonialRow({ item }: { item: Testimonial }) {
  const [editing, setEditing] = useState(false);
  const done = useCallback(() => setEditing(false), []);

  if (editing) {
    return (
      <li className="bg-panel p-4">
        <TestimonialForm item={item} onDone={done} />
        <button type="button" onClick={done} className="mt-2 text-sm text-muted hover:text-text">Cancel</button>
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-start gap-4 bg-panel p-4">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {item.name}
          {item.detail && <span className="font-normal text-muted"> · {item.detail}</span>}
          {!item.is_active && <span className="ml-2 rounded bg-panel-2 px-1.5 py-0.5 text-xs font-medium text-muted">Hidden</span>}
        </p>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{item.quote || item.quote_ms}</p>
      </div>
      <button type="button" onClick={() => setEditing(true)} className="text-sm font-medium text-cyan hover:underline">Edit</button>
      <ConfirmDelete action={deleteTestimonial.bind(null, item.id)} message={`Delete ${item.name}'s feedback?`} />
    </li>
  );
}
