"use client";

import Image from "next/image";
import { useActionState, useCallback, useState } from "react";
import { deleteFabric, saveFabric, type FormState } from "@/app/admin/actions";
import { FABRIC_FAMILIES, fabricImage, rm, type GuideFabric, type PriceMode } from "@/lib/guide";
import { imageUrl } from "@/lib/utils";
import { ConfirmDelete } from "./ConfirmDelete";
import { PhotoField } from "./PhotoField";

const button = "rounded-lg bg-blue px-5 py-2.5 font-semibold text-white hover:bg-primary-hover disabled:opacity-60";

/** How the Jersey Guide prices a fabric: "Included", "+RM4" or "Price on WhatsApp" */
export function fabricPriceLabel(f: Pick<GuideFabric, "price_mode" | "upgrade_price">) {
  if (f.price_mode === "included") return "Included";
  if (f.price_mode === "upgrade" && f.upgrade_price !== null) return `+${rm(Number(f.upgrade_price))}`;
  return "Price on WhatsApp";
}

/** Add a fabric, or edit one. A new fabric's form starts empty again after each add. */
export function FabricForm({ fabric, onDone }: { fabric?: GuideFabric; onDone?: () => void }) {
  const [round, setRound] = useState(0);
  const [state, action, pending] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await saveFabric(prev, formData);
    if (result?.success) {
      if (fabric) onDone?.();
      else setRound((n) => n + 1);
    }
    return result;
  }, undefined);

  return (
    <form action={action} className="space-y-4">
      {fabric && <input type="hidden" name="id" value={fabric.id} />}
      <FabricFields key={round} fabric={fabric} />
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Saving…" : fabric ? "Save fabric" : "Add fabric"}
        </button>
        {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        {state?.success && !fabric && <p role="status" className="text-sm text-emerald-700">{state.success}</p>}
      </div>
    </form>
  );
}

function FabricFields({ fabric }: { fabric?: GuideFabric }) {
  const key = fabric?.id ?? "new";
  const [mode, setMode] = useState<PriceMode>(fabric?.price_mode ?? "included");
  const builtIn = fabric ? fabricImage(fabric.slug) : null;

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <div>
          <label className="label" htmlFor={`fn-${key}`}>Name</label>
          <input id={`fn-${key}`} name="name" required defaultValue={fabric?.name} placeholder="e.g. Lycra" className="input" />
        </div>
        <div>
          <label className="label" htmlFor={`ff-${key}`}>Group</label>
          <select id={`ff-${key}`} name="family" defaultValue={fabric?.family ?? "mesh"} className="input">
            {FABRIC_FAMILIES.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* English on the left, Bahasa Melayu on the right (empty = the English shows on the Malay website) */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`fd-${key}`}>What it feels like</label>
          <textarea id={`fd-${key}`} name="description" rows={2} defaultValue={fabric?.description ?? ""} placeholder="e.g. Stretchy and smooth, so it moves with you." className="input" />
        </div>
        <div>
          <label className="label" htmlFor={`fdm-${key}`}>In Bahasa Melayu</label>
          <textarea id={`fdm-${key}`} name="description_ms" lang="ms" rows={2} defaultValue={fabric?.description_ms ?? ""} className="input" />
        </div>
      </div>

      <fieldset>
        <legend className="label">Price</legend>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" name="price_mode" value="included" checked={mode === "included"} onChange={() => setMode("included")} className="accent-(--color-blue)" />
            Included, no extra charge
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="price_mode" value="upgrade" checked={mode === "upgrade"} onChange={() => setMode("upgrade")} className="accent-(--color-blue)" />
            Upgrade, extra per piece
          </label>
          <span className="flex items-center gap-2">
            <label htmlFor={`fu-${key}`} className="text-muted">+RM</label>
            <input
              id={`fu-${key}`}
              name="upgrade_price"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              disabled={mode !== "upgrade"}
              required={mode === "upgrade"}
              defaultValue={fabric?.upgrade_price ?? ""}
              className="input w-24 disabled:opacity-50"
            />
          </span>
          <label className="flex items-center gap-2">
            <input type="radio" name="price_mode" value="ask" checked={mode === "ask"} onChange={() => setMode("ask")} className="accent-(--color-blue)" />
            Price on WhatsApp
          </label>
        </div>
      </fieldset>

      <PhotoField
        label="Photo"
        initial={fabric?.image_path ?? null}
        fallback={builtIn ? <Image src={builtIn} alt="" fill sizes="96px" className="object-cover" /> : <span className="text-xs text-muted">No photo</span>}
        fallbackNote={
          builtIn
            ? "The site's own close-up of this fabric. Upload a photo to replace it."
            : "No photo yet. The website shows the fabric's name on a grey tile until you add one."
        }
        hint="A square close-up of the fabric works best."
      />

      <div className="flex flex-wrap items-end gap-4">
        <div className="w-24">
          <label className="label" htmlFor={`fo-${key}`}>Order</label>
          <input id={`fo-${key}`} name="sort_order" type="number" defaultValue={fabric?.sort_order ?? 0} className="input" />
        </div>
        {fabric && (
          <label className="flex items-center gap-2 pb-2.5 text-sm">
            <input type="checkbox" name="is_active" defaultChecked={fabric.is_active} className="h-4 w-4 accent-(--color-blue)" />
            Show on website
          </label>
        )}
      </div>
    </>
  );
}

/** One fabric in the list: its photo, name, group and price, with Edit and Delete */
export function FabricRow({ fabric }: { fabric: GuideFabric }) {
  const [editing, setEditing] = useState(false);
  const done = useCallback(() => setEditing(false), []);
  const photo = fabric.image_path ? imageUrl(fabric.image_path) : fabricImage(fabric.slug);
  const group = FABRIC_FAMILIES.find((f) => f.id === fabric.family)?.name;

  if (editing) {
    return (
      <li className="bg-panel p-4">
        <FabricForm fabric={fabric} onDone={done} />
        <button type="button" onClick={done} className="mt-2 text-sm text-muted hover:text-text">Cancel</button>
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center gap-4 bg-panel p-4">
      <div className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-panel-2">
        {photo ? <Image src={photo} alt="" fill sizes="56px" className="object-cover" /> : <span className="text-[10px] text-muted">No photo</span>}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {fabric.name}
          {!fabric.is_active && <span className="ml-2 rounded bg-panel-2 px-1.5 py-0.5 text-xs font-medium text-muted">Hidden</span>}
        </p>
        <p className="mt-0.5 text-sm text-muted">
          {group}, {fabricPriceLabel(fabric)}
        </p>
      </div>
      <button type="button" onClick={() => setEditing(true)} className="text-sm font-medium text-cyan hover:underline">Edit</button>
      <ConfirmDelete action={deleteFabric.bind(null, fabric.id)} message={`Delete ${fabric.name}?`} />
    </li>
  );
}
