"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { resetSizeChart, saveSizeChart } from "@/app/admin/actions";
import { AGES, CUTS, chartImage, sameAsOriginal, type Age, type Cut, type SizeRow } from "@/lib/guide";
import { ConfirmDelete } from "./ConfirmDelete";
import { PhotoField } from "./PhotoField";

export type ChartData = {
  cut: Cut;
  age: Age;
  rows: SizeRow[];
  image_path: string | null;
  /** Changed in Admin (there's a saved copy), so it can go back to the original */
  custom: boolean;
  /** Changes when the saved chart changes, so the form starts again from what was saved */
  version: string;
};

type RowDraft = { key: string; size: string; chest: string; length: string; sleeve: string };

const button = "rounded-lg bg-blue px-5 py-2.5 font-semibold text-white hover:bg-primary-hover disabled:opacity-60";
const small = "text-sm font-medium text-cyan hover:underline disabled:text-muted disabled:no-underline";
const pill = (on: boolean) =>
  `rounded-lg px-3.5 py-2 text-sm font-medium transition ${on ? "bg-blue/15 text-cyan" : "text-muted hover:bg-panel-2 hover:text-text"}`;

/** Admin > Jersey Guide > Size charts: pick one of the six charts, then edit its numbers and picture */
export function SizeChartEditor({ charts }: { charts: ChartData[] }) {
  const [cut, setCut] = useState<Cut>("short-sleeve");
  const [age, setAge] = useState<Age>("adults");
  const chart = charts.find((c) => c.cut === cut && c.age === age)!;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-6">
        <div role="group" aria-label="Cut" className="flex flex-wrap gap-1">
          {CUTS.map((c) => (
            <button key={c.id} type="button" aria-pressed={cut === c.id} onClick={() => setCut(c.id)} className={pill(cut === c.id)}>
              {c.name}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Age" className="flex flex-wrap gap-1">
          {AGES.map((a) => (
            <button key={a.id} type="button" aria-pressed={age === a.id} onClick={() => setAge(a.id)} className={pill(age === a.id)}>
              {a.name}
            </button>
          ))}
        </div>
      </div>
      <ChartForm key={`${cut}-${age}`} chart={chart} />
    </div>
  );
}

function ChartForm({ chart }: { chart: ChartData }) {
  const [state, action, pending] = useActionState(saveSizeChart, undefined);
  const name = `${CUTS.find((c) => c.id === chart.cut)!.name}, ${AGES.find((a) => a.id === chart.age)!.name.toLowerCase()}`;

  return (
    <form action={action} className="rounded-xl border border-line bg-panel p-5">
      <input type="hidden" name="cut" value={chart.cut} />
      <input type="hidden" name="age" value={chart.age} />
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-semibold">{name}</h2>
        {chart.custom && (
          <ConfirmDelete
            action={resetSizeChart.bind(null, chart.cut, chart.age)}
            message="Go back to the original numbers and picture?"
            label="Reset to original"
            confirmLabel="Yes, reset"
            busyLabel="Resetting…"
          />
        )}
      </div>
      <p className="mt-1 text-sm text-muted">In inches, measured with the jersey laid flat. The website also shows centimetres.</p>
      {/* Remounts when the saved chart changes (saved or reset), so it starts from what's saved */}
      <ChartFields key={chart.version} chart={chart} />
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Saving…" : "Save chart"}
        </button>
        {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        {state?.success && <p role="status" className="text-sm text-emerald-700">{state.success}</p>}
      </div>
    </form>
  );
}

function ChartFields({ chart }: { chart: ChartData }) {
  const [rows, setRows] = useState<RowDraft[]>(() =>
    chart.rows.map((r) => ({ key: crypto.randomUUID(), size: r.size, chest: String(r.chest), length: String(r.length), sleeve: String(r.sleeve) })),
  );

  // The original picture is only offered while the numbers still match it
  const parsed = rows.map((r) => ({ size: r.size.trim().toUpperCase(), chest: Number(r.chest), length: Number(r.length), sleeve: Number(r.sleeve) }));
  const matchesOriginal = sameAsOriginal(chart.cut, chart.age, parsed);

  const set = (key: string, field: keyof Omit<RowDraft, "key">, value: string) =>
    setRows((list) => list.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  const move = (index: number, step: number) =>
    setRows((list) => {
      const next = [...list];
      const target = index + step;
      if (target < 0 || target >= next.length) return list;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const cell = (row: RowDraft, field: "chest" | "length" | "sleeve", label: string) => (
    <td className="py-2 pr-3">
      <input
        aria-label={`${row.size || "New size"}: ${label} in inches`}
        type="number"
        min={0}
        step="0.1"
        inputMode="decimal"
        value={row[field]}
        onChange={(e) => set(row.key, field, e.target.value)}
        className="input w-24"
      />
    </td>
  );

  return (
    <>
      <input
        type="hidden"
        name="rows"
        value={JSON.stringify(rows.map(({ size, chest, length, sleeve }) => ({ size, chest, length, sleeve })))}
      />
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th scope="col" className="pb-2 font-medium">Size</th>
              <th scope="col" className="pb-2 font-medium">Chest</th>
              <th scope="col" className="pb-2 font-medium">Length</th>
              <th scope="col" className="pb-2 font-medium">Sleeve</th>
              <th scope="col" className="pb-2"><span className="sr-only">Move or remove</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={row.key} className="border-t border-line">
                <td className="py-2 pr-3">
                  <input
                    aria-label={`Row ${i + 1}: size`}
                    value={row.size}
                    maxLength={8}
                    onChange={(e) => set(row.key, "size", e.target.value)}
                    className="input w-20 uppercase"
                  />
                </td>
                {cell(row, "chest", "chest")}
                {cell(row, "length", "length")}
                {cell(row, "sleeve", "sleeve")}
                <td className="py-2">
                  <span className="flex justify-end gap-3 whitespace-nowrap">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className={small} aria-label={`Move ${row.size || "row"} up`}>
                      Up
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} className={small} aria-label={`Move ${row.size || "row"} down`}>
                      Down
                    </button>
                    <button
                      type="button"
                      onClick={() => setRows((list) => list.filter((r) => r.key !== row.key))}
                      className="text-sm font-medium text-red-400 hover:underline"
                      aria-label={`Remove ${row.size || "row"}`}
                    >
                      Remove
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        onClick={() => setRows((list) => [...list, { key: crypto.randomUUID(), size: "", chest: "", length: "", sleeve: "" }])}
        className={`${small} mt-3`}
      >
        Add a size
      </button>

      <div className="mt-6 border-t border-line pt-5">
        <PhotoField
          label="Chart picture to download"
          initial={chart.image_path}
          fallback={
            matchesOriginal ? (
              <Image src={chartImage(chart.cut, chart.age)} alt="" fill sizes="96px" className="object-cover" />
            ) : (
              <span className="px-2 text-center text-xs text-muted">None</span>
            )
          }
          fallbackNote={
            matchesOriginal
              ? "Visitors can save the original chart picture, because the numbers still match it."
              : "The numbers no longer match the original picture, so the download link is hidden. Upload a picture with these numbers to offer it again."
          }
          hint="Optional. Visitors see it as “Save this chart”."
        />
      </div>
    </>
  );
}
