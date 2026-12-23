"use client";

import { useActionState, useState } from "react";
import { saveGuidePrices } from "@/app/admin/actions";
import { DEFAULT_PRICE_NOTE, tierRanges, type PriceAddon, type PriceTier } from "@/lib/guide";
import { en } from "@/lib/i18n/en";

type TierDraft = { key: string; min_qty: string; price: string };
type AddonDraft = { key: string; name: string; name_ms: string; price: string };

const button = "rounded-lg bg-blue px-5 py-2.5 font-semibold text-white hover:bg-primary-hover disabled:opacity-60";
const small = "text-sm font-medium text-cyan hover:underline disabled:text-muted disabled:no-underline";

/** Admin > Jersey Guide > Prices: the price list as the Jersey Guide shows it */
export function PriceListForm({
  tiers,
  addons,
  listOn,
  note,
  noteMs,
}: {
  tiers: PriceTier[];
  addons: PriceAddon[];
  listOn: boolean;
  note: string | null;
  noteMs: string | null;
}) {
  const [state, action, pending] = useActionState(saveGuidePrices, undefined);
  const [tierRows, setTierRows] = useState<TierDraft[]>(() =>
    [...tiers].sort((a, b) => a.min_qty - b.min_qty).map((t) => ({ key: t.id, min_qty: String(t.min_qty), price: String(t.price) })),
  );
  const [addonRows, setAddonRows] = useState<AddonDraft[]>(() =>
    addons.map((a) => ({ key: a.id, name: a.name, name_ms: a.name_ms ?? "", price: String(a.price) })),
  );

  // How each step reads on the website, worked out from the numbers as they are typed
  const valid = tierRows.filter((r) => /^\d+$/.test(r.min_qty.trim()) && Number(r.min_qty) >= 1);
  const ranges = new Map(
    tierRanges(valid.map((r) => ({ id: r.key, min_qty: Number(r.min_qty), price: 0 }))).map((r) => [r.id, en.guide.pieces(r.min_qty, r.max_qty)]),
  );

  const payload = JSON.stringify({
    tiers: tierRows.map(({ min_qty, price }) => ({ min_qty, price })),
    addons: addonRows.map(({ name, name_ms, price }) => ({ name, name_ms, price })),
  });

  const setTier = (key: string, field: "min_qty" | "price", value: string) =>
    setTierRows((rows) => rows.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  const setAddon = (key: string, field: "name" | "name_ms" | "price", value: string) =>
    setAddonRows((rows) => rows.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  const moveAddon = (index: number, step: number) =>
    setAddonRows((rows) => {
      const next = [...rows];
      const target = index + step;
      if (target < 0 || target >= next.length) return rows;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  return (
    <form action={action} className="space-y-10">
      <input type="hidden" name="payload" value={payload} />

      <label className="flex items-center gap-3 rounded-xl border border-line bg-panel p-4 font-medium">
        <input type="checkbox" name="price_list_on" defaultChecked={listOn} className="h-4 w-4 accent-(--color-blue)" />
        Show the price list on the Jersey Guide
      </label>

      {/* ---------- Quantity steps ---------- */}
      <section aria-labelledby="tiers-title" className="rounded-xl border border-line bg-panel p-5">
        <h2 id="tiers-title" className="font-semibold">Price per piece, by quantity</h2>
        <p className="mt-1 text-sm text-muted">
          Each step runs up to the next one. Steps from 1, 5 and 30 pieces show as 1–4, 5–29 and 30+.
        </p>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th scope="col" className="pb-2 font-medium">From (pieces)</th>
              <th scope="col" className="pb-2 font-medium">Price per piece (RM)</th>
              <th scope="col" className="pb-2 font-medium">Shows as</th>
              <th scope="col" className="pb-2"><span className="sr-only">Remove</span></th>
            </tr>
          </thead>
          <tbody>
            {tierRows.map((row, i) => (
              <tr key={row.key} className="border-t border-line">
                <td className="py-2 pr-3">
                  <input
                    aria-label={`Step ${i + 1}: from how many pieces`}
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    value={row.min_qty}
                    onChange={(e) => setTier(row.key, "min_qty", e.target.value)}
                    className="input w-28"
                  />
                </td>
                <td className="py-2 pr-3">
                  <input
                    aria-label={`Step ${i + 1}: price per piece in RM`}
                    type="number"
                    min={0}
                    step="0.01"
                    inputMode="decimal"
                    value={row.price}
                    onChange={(e) => setTier(row.key, "price", e.target.value)}
                    className="input w-28"
                  />
                </td>
                <td className="py-2 pr-3 text-muted tabular-nums">{ranges.get(row.key) ?? "–"}</td>
                <td className="py-2 text-right">
                  <button
                    type="button"
                    onClick={() => setTierRows((rows) => rows.filter((r) => r.key !== row.key))}
                    className="text-sm font-medium text-red-400 hover:underline"
                    aria-label={`Remove step ${i + 1}`}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!tierRows.length && <p className="mt-3 text-sm text-muted">No steps yet. Add one, or turn the price list off.</p>}
        <button
          type="button"
          onClick={() => setTierRows((rows) => [...rows, { key: crypto.randomUUID(), min_qty: "", price: "" }])}
          className={`${small} mt-4`}
        >
          Add a step
        </button>
      </section>

      {/* ---------- Add-ons ---------- */}
      <section aria-labelledby="addons-title" className="rounded-xl border border-line bg-panel p-5">
        <h2 id="addons-title" className="font-semibold">Add-ons</h2>
        <p className="mt-1 text-sm text-muted">Added to the price per piece, for example a collar or long sleeves.</p>
        <ul className="mt-4 space-y-3">
          {addonRows.map((row, i) => (
            <li key={row.key} className="grid gap-3 border-t border-line pt-3 sm:grid-cols-[1fr_1fr_8rem_auto] sm:items-end">
              <div>
                <label className="label" htmlFor={`an-${row.key}`}>Name</label>
                <input id={`an-${row.key}`} value={row.name} onChange={(e) => setAddon(row.key, "name", e.target.value)} placeholder="e.g. Collar" className="input" />
              </div>
              <div>
                <label className="label" htmlFor={`am-${row.key}`}>Name in Bahasa Melayu</label>
                <input id={`am-${row.key}`} lang="ms" value={row.name_ms} onChange={(e) => setAddon(row.key, "name_ms", e.target.value)} placeholder="cth. Kolar" className="input" />
              </div>
              <div>
                <label className="label" htmlFor={`ap-${row.key}`}>Extra (RM)</label>
                <input
                  id={`ap-${row.key}`}
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  value={row.price}
                  onChange={(e) => setAddon(row.key, "price", e.target.value)}
                  className="input"
                />
              </div>
              <div className="flex gap-3 pb-2.5">
                <button type="button" onClick={() => moveAddon(i, -1)} disabled={i === 0} className={small} aria-label={`Move ${row.name || "add-on"} up`}>
                  Up
                </button>
                <button type="button" onClick={() => moveAddon(i, 1)} disabled={i === addonRows.length - 1} className={small} aria-label={`Move ${row.name || "add-on"} down`}>
                  Down
                </button>
                <button
                  type="button"
                  onClick={() => setAddonRows((rows) => rows.filter((r) => r.key !== row.key))}
                  className="text-sm font-medium text-red-400 hover:underline"
                  aria-label={`Remove ${row.name || "add-on"}`}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
        {!addonRows.length && <p className="mt-3 text-sm text-muted">No add-ons. The Jersey Guide leaves this part out.</p>}
        <button
          type="button"
          onClick={() => setAddonRows((rows) => [...rows, { key: crypto.randomUUID(), name: "", name_ms: "", price: "" }])}
          className={`${small} mt-4`}
        >
          Add an add-on
        </button>
      </section>

      {/* ---------- The line under the price list ---------- */}
      <section aria-labelledby="note-title" className="rounded-xl border border-line bg-panel p-5">
        <h2 id="note-title" className="font-semibold">Line under the price list</h2>
        <p className="mt-1 text-sm text-muted">Shown in bold beside the WhatsApp button. Leave both empty to show nothing.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="price_note">English</label>
            <input id="price_note" name="price_note" defaultValue={note ?? ""} placeholder={DEFAULT_PRICE_NOTE.en} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="price_note_ms">Bahasa Melayu</label>
            <input id="price_note_ms" name="price_note_ms" lang="ms" defaultValue={noteMs ?? ""} placeholder={DEFAULT_PRICE_NOTE.ms} className="input" />
          </div>
        </div>
        <p className="mt-2 text-xs text-muted">Fabric prices (included, upgrades, price on WhatsApp) come from each fabric, under Fabrics.</p>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Saving…" : "Save price list"}
        </button>
        {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        {state?.success && <p role="status" className="text-sm text-emerald-700">{state.success}</p>}
      </div>
    </form>
  );
}
