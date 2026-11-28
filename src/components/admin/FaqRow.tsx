"use client";

import { useCallback, useState } from "react";
import { deleteFaq } from "@/app/admin/actions";
import type { Faq } from "@/lib/types";
import { ConfirmDelete } from "./ConfirmDelete";
import { FaqForm } from "./FaqForm";

export function FaqRow({ faq }: { faq: Faq }) {
  const [editing, setEditing] = useState(false);
  const done = useCallback(() => setEditing(false), []);

  if (editing) {
    return (
      <li className="bg-panel p-4">
        <FaqForm faq={faq} onDone={done} />
        <button type="button" onClick={done} className="mt-2 text-sm text-muted hover:text-text">Cancel</button>
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-start gap-4 bg-panel p-4">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {faq.question}
          {!faq.is_active && <span className="ml-2 rounded bg-panel-2 px-1.5 py-0.5 text-xs font-medium text-muted">Hidden</span>}
        </p>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{faq.answer}</p>
      </div>
      <button type="button" onClick={() => setEditing(true)} className="text-sm font-medium text-cyan hover:underline">Edit</button>
      <ConfirmDelete action={deleteFaq.bind(null, faq.id)} message={`Delete "${faq.question}"?`} />
    </li>
  );
}
