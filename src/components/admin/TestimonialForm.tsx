"use client";

import { useActionState, useState } from "react";
import { saveTestimonial, type FormState } from "@/app/admin/actions";
import { QUOTE_MAX, type Testimonial } from "@/lib/types";

/** Their words in one language, with a count of how much of the card they use */
function Words({ id, name, label, lang, value }: { id: string; name: string; label: string; lang?: string; value: string }) {
  const [length, setLength] = useState(value.length);
  const near = length > QUOTE_MAX - 30;
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <textarea
        id={id}
        name={name}
        lang={lang}
        rows={4}
        maxLength={QUOTE_MAX}
        defaultValue={value}
        onChange={(e) => setLength(e.target.value.length)}
        aria-describedby={`${id}-count`}
        className="input"
      />
      <p id={`${id}-count`} className={`mt-1 text-right text-xs tabular-nums ${near ? "font-semibold text-amber-800" : "text-muted"}`}>
        {length} / {QUOTE_MAX}
      </p>
    </div>
  );
}

/** Add a customer's feedback, or edit one. Only real feedback, shown with the customer's OK. */
export function TestimonialForm({ item, onDone }: { item?: Testimonial; onDone?: () => void }) {
  const key = item?.id ?? "new";
  // Each saved new entry starts a fresh form (new fields, counters back to 0)
  const [round, setRound] = useState(0);

  // Saved: start the form afresh (a new entry) or close it (an edit)
  const [state, action, pending] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await saveTestimonial(prev, formData);
    if (result?.success) {
      if (!item) setRound((r) => r + 1);
      onDone?.();
    }
    return result;
  }, undefined);

  return (
    <form key={round} action={action} className="space-y-3">
      {item && <input type="hidden" name="id" value={item.id} />}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`n-${key}`}>Customer&apos;s name</label>
          <input id={`n-${key}`} name="name" required defaultValue={item?.name} placeholder="As they agreed to be named, e.g. a first name" className="input" />
        </div>
        <div className="hidden sm:block" />
        <div>
          <label className="label" htmlFor={`d-${key}`}>Team, school or company, and what they ordered</label>
          <input id={`d-${key}`} name="detail" defaultValue={item?.detail ?? ""} placeholder="e.g. Futsal team, 20 jerseys" className="input" />
        </div>
        <div>
          <label className="label" htmlFor={`dm-${key}`}>The same in Bahasa Melayu</label>
          <input id={`dm-${key}`} name="detail_ms" lang="ms" defaultValue={item?.detail_ms ?? ""} placeholder="cth. Pasukan futsal, 20 helai jersi" className="input" />
        </div>
        <Words id={`q-${key}`} name="quote" label="Their words (English)" value={item?.quote ?? ""} />
        <Words id={`qm-${key}`} name="quote_ms" lang="ms" label="Their words (Bahasa Melayu)" value={item?.quote_ms ?? ""} />
      </div>
      <p className="text-xs text-muted">
        Fill in at least one language; the website shows the other when one is empty. Copy their words as they wrote them.
        Each one shows on a card, so up to {QUOTE_MAX} characters; short words show larger.
      </p>

      <div className="flex flex-wrap items-end gap-4">
        <div className="w-24">
          <label className="label" htmlFor={`o-${key}`}>Order</label>
          <input id={`o-${key}`} name="sort_order" type="number" defaultValue={item?.sort_order ?? 0} className="input" />
        </div>
        {item && (
          <label className="flex items-center gap-2 pb-2.5 text-sm">
            <input type="checkbox" name="is_active" defaultChecked={item.is_active} className="h-4 w-4 accent-(--color-blue)" />
            Show on website
          </label>
        )}
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-blue px-5 py-2.5 font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
        >
          {pending ? "Saving…" : item ? "Save feedback" : "Add feedback"}
        </button>
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state?.success && !item && <p role="status" className="text-sm text-emerald-700">{state.success}</p>}
    </form>
  );
}
