"use client";

import Image from "next/image";
import { useActionState, useCallback, useState } from "react";
import { deleteCollar, saveCollar, type FormState } from "@/app/admin/actions";
import { CollarArt, hasCollarArt } from "@/components/site/CollarArt";
import { COLLAR_FAMILIES, type GuideCollar } from "@/lib/guide";
import { imageUrl } from "@/lib/utils";
import { ConfirmDelete } from "./ConfirmDelete";
import { PhotoField } from "./PhotoField";

const button = "rounded-lg bg-blue px-5 py-2.5 font-semibold text-white hover:bg-primary-hover disabled:opacity-60";

/** Add a collar type, or edit one. A new collar's form starts empty again after each add. */
export function CollarForm({ collar, onDone }: { collar?: GuideCollar; onDone?: () => void }) {
  const [round, setRound] = useState(0);
  const [state, action, pending] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await saveCollar(prev, formData);
    if (result?.success) {
      if (collar) onDone?.();
      else setRound((n) => n + 1);
    }
    return result;
  }, undefined);

  return (
    <form action={action} className="space-y-4">
      {collar && <input type="hidden" name="id" value={collar.id} />}
      <CollarFields key={round} collar={collar} />
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Saving…" : collar ? "Save collar" : "Add collar"}
        </button>
        {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        {state?.success && !collar && <p role="status" className="text-sm text-emerald-700">{state.success}</p>}
      </div>
    </form>
  );
}

function CollarFields({ collar }: { collar?: GuideCollar }) {
  const key = collar?.id ?? "new";
  const [code, setCode] = useState(collar?.code ?? "");
  const drawn = hasCollarArt(code.trim().toUpperCase());

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-[8rem_2fr_1fr]">
        <div>
          <label className="label" htmlFor={`cc-${key}`}>Code</label>
          <input
            id={`cc-${key}`}
            name="code"
            required
            maxLength={10}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="e.g. V07"
            className="input uppercase"
          />
        </div>
        <div>
          <label className="label" htmlFor={`cn-${key}`}>Name</label>
          <input id={`cn-${key}`} name="name" required defaultValue={collar?.name} placeholder="e.g. V-Neck Zip" className="input" />
        </div>
        <div>
          <label className="label" htmlFor={`cf-${key}`}>Group</label>
          <select id={`cf-${key}`} name="family" defaultValue={collar?.family ?? "round"} className="input">
            {COLLAR_FAMILIES.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </div>
      </div>
      <p className="-mt-2 text-xs text-muted">Customers type the code on WhatsApp, so keep it short and unique.</p>

      <PhotoField
        label="Picture"
        initial={collar?.image_path ?? null}
        fallback={drawn ? <CollarArt code={code.trim().toUpperCase()} className="w-[80%]" /> : <span className="text-xs text-muted">None</span>}
        fallbackNote={
          drawn
            ? "The site's own line drawing for this code. Upload a picture to replace it."
            : "No line drawing for this code. Upload a picture, or the website shows the code in its place."
        }
      />

      <div className="flex flex-wrap items-end gap-4">
        <div className="w-24">
          <label className="label" htmlFor={`co-${key}`}>Order</label>
          <input id={`co-${key}`} name="sort_order" type="number" defaultValue={collar?.sort_order ?? 0} className="input" />
        </div>
        <label className="flex items-center gap-2 pb-2.5 text-sm">
          <input type="checkbox" name="is_new" defaultChecked={collar?.is_new ?? false} className="h-4 w-4 accent-(--color-blue)" />
          Show a &ldquo;New&rdquo; badge
        </label>
        {collar && (
          <label className="flex items-center gap-2 pb-2.5 text-sm">
            <input type="checkbox" name="is_active" defaultChecked={collar.is_active} className="h-4 w-4 accent-(--color-blue)" />
            Show on website
          </label>
        )}
      </div>
    </>
  );
}

/** One collar in the list: its picture or drawing, code and name, with Edit and Delete */
export function CollarRow({ collar }: { collar: GuideCollar }) {
  const [editing, setEditing] = useState(false);
  const done = useCallback(() => setEditing(false), []);

  if (editing) {
    return (
      <li className="bg-panel p-4">
        <CollarForm collar={collar} onDone={done} />
        <button type="button" onClick={done} className="mt-2 text-sm text-muted hover:text-text">Cancel</button>
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center gap-4 bg-panel p-4">
      <div className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-panel-2 text-text">
        {collar.image_path ? (
          <Image src={imageUrl(collar.image_path)} alt="" fill sizes="56px" className="object-cover" />
        ) : hasCollarArt(collar.code) ? (
          <CollarArt code={collar.code} className="w-[80%]" />
        ) : (
          <span className="text-xs font-semibold text-muted">{collar.code}</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          <span className="tabular-nums">{collar.code}</span> {collar.name}
          {collar.is_new && <span className="ml-2 rounded bg-blue/15 px-1.5 py-0.5 text-xs font-medium text-cyan">New</span>}
          {!collar.is_active && <span className="ml-2 rounded bg-panel-2 px-1.5 py-0.5 text-xs font-medium text-muted">Hidden</span>}
        </p>
        <p className="mt-0.5 text-sm text-muted">{COLLAR_FAMILIES.find((f) => f.id === collar.family)?.name}</p>
      </div>
      <button type="button" onClick={() => setEditing(true)} className="text-sm font-medium text-cyan hover:underline">Edit</button>
      <ConfirmDelete action={deleteCollar.bind(null, collar.id)} message={`Delete ${collar.code} ${collar.name}?`} />
    </li>
  );
}
