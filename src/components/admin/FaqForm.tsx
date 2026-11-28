"use client";

import { useActionState, useEffect, useRef } from "react";
import { saveFaq } from "@/app/admin/actions";
import type { Faq } from "@/lib/types";

/** Add a new FAQ, or edit an existing one. */
export function FaqForm({ faq, onDone }: { faq?: Faq; onDone?: () => void }) {
  const [state, action, pending] = useActionState(saveFaq, undefined);
  const form = useRef<HTMLFormElement>(null);
  const key = faq?.id ?? "new";

  useEffect(() => {
    if (state?.success) {
      if (!faq) form.current?.reset();
      onDone?.();
    }
  }, [state, faq, onDone]);

  return (
    <form ref={form} action={action} className="space-y-3">
      {faq && <input type="hidden" name="id" value={faq.id} />}
      {/* English on the left, Bahasa Melayu on the right (empty = the English shows on the Malay website) */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor={`q-${key}`}>Question</label>
            <input id={`q-${key}`} name="question" required defaultValue={faq?.question} placeholder="e.g. How long does an order take?" className="input" />
          </div>
          <div>
            <label className="label" htmlFor={`a-${key}`}>Answer</label>
            <textarea id={`a-${key}`} name="answer" required rows={3} defaultValue={faq?.answer} className="input" />
          </div>
        </div>
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor={`qm-${key}`}>Question in Bahasa Melayu</label>
            <input id={`qm-${key}`} name="question_ms" lang="ms" defaultValue={faq?.question_ms ?? ""} placeholder="cth. Berapa lama tempahan siap?" className="input" />
          </div>
          <div>
            <label className="label" htmlFor={`am-${key}`}>Answer in Bahasa Melayu</label>
            <textarea id={`am-${key}`} name="answer_ms" lang="ms" rows={3} defaultValue={faq?.answer_ms ?? ""} className="input" />
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <div className="w-24">
          <label className="label" htmlFor={`o-${key}`}>Order</label>
          <input id={`o-${key}`} name="sort_order" type="number" defaultValue={faq?.sort_order ?? 0} className="input" />
        </div>
        {faq && (
          <label className="flex items-center gap-2 pb-2.5 text-sm">
            <input type="checkbox" name="is_active" defaultChecked={faq.is_active} className="h-4 w-4 accent-(--color-blue)" />
            Show on website
          </label>
        )}
        <button type="submit" disabled={pending} className="rounded-lg bg-blue px-5 py-2.5 font-semibold text-white hover:bg-primary-hover disabled:opacity-60">
          {pending ? "Saving…" : faq ? "Save FAQ" : "Add FAQ"}
        </button>
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state?.success && !faq && <p role="status" className="text-sm text-emerald-700">{state.success}</p>}
    </form>
  );
}
