"use client";

import { useState } from "react";
import { MeasureDiagram } from "@/components/site/MeasureDiagram";
import {
  AGES,
  CUTS,
  measure,
  startSize,
  type Age,
  type Cut,
  type Dimension,
  type SizeCharts,
  type Unit,
} from "@/lib/guide";
import { useI18n } from "@/lib/i18n/client";

// Column labels come from the dictionary (t.guide.chest / length / sleeve)
const COLUMNS: Dimension[] = ["chest", "length", "sleeve"];

// Same two levels as the catalogue: filled chips for the cut, quieter underlined tabs for the age
const chip = (active: boolean) =>
  `inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition-colors duration-150 ${
    active ? "bg-fg text-white" : "bg-white text-fg-muted ring-1 ring-fg/12 hover:text-fg hover:ring-fg/35"
  }`;
const tab = (active: boolean) =>
  `relative inline-flex min-h-11 shrink-0 items-center px-1 text-sm font-semibold transition-colors duration-150 after:absolute after:inset-x-1 after:bottom-0 after:h-0.5 after:rounded-full after:bg-fg after:transition-transform after:duration-200 after:ease-enter ${
    active ? "text-fg after:scale-x-100" : "text-fg-muted after:scale-x-0 hover:text-fg"
  }`;

/**
 * The size chart tool: pick a cut, adults or kids, and inches or cm; tap a size to see its
 * measurements drawn on the jersey. The choice is kept in the address (?cut=&age=&unit=),
 * so a link to one exact chart can be sent on WhatsApp.
 */
export function SizeGuide({
  initial,
  charts,
  pictures,
}: {
  initial: { cut: Cut; age: Age; unit: Unit };
  /** The charts as edited in Admin > Jersey Guide (DESIGN.md, Revision 27) */
  charts: SizeCharts;
  /** The picture to download per "cut-age", or null when there is none that matches the numbers */
  pictures: Record<string, string | null>;
}) {
  const { t } = useI18n();
  const [cut, setCut] = useState(initial.cut);
  const [age, setAge] = useState(initial.age);
  const [unit, setUnit] = useState(initial.unit);
  const [size, setSize] = useState(() => startSize(charts[initial.cut][initial.age], initial.age));
  const [active, setActive] = useState<Dimension | null>(null);

  const rows = charts[cut][age];
  const picture = pictures[`${cut}-${age}`];
  const row = rows.find((r) => r.size === size) ?? rows[0];
  const unitWord = t.guide.unitWords[unit];

  // Rewrite the address without a navigation (Next keeps its router in step)
  const remember = (next: { cut?: Cut; age?: Age; unit?: Unit }) => {
    const params = new URLSearchParams(window.location.search);
    params.set("cut", next.cut ?? cut);
    params.set("age", next.age ?? age);
    if ((next.unit ?? unit) === "cm") params.set("unit", "cm");
    else params.delete("unit");
    window.history.replaceState(null, "", `${window.location.pathname}?${params}${window.location.hash}`);
  };

  const pickCut = (next: Cut) => {
    setCut(next);
    remember({ cut: next });
  };
  const pickAge = (next: Age) => {
    if (next !== age) setSize(startSize(charts[cut][next], next));
    setAge(next);
    remember({ age: next });
  };
  const pickUnit = (next: Unit) => {
    setUnit(next);
    remember({ unit: next });
  };

  return (
    <div>
      {/* Controls */}
      {/* The quick reveal: the chart can be on the first screen as the guide opens (DESIGN.md, Revision 23) */}
      <div className="reveal reveal-quick mt-12">
        <div role="group" aria-label={t.guide.cutGroup} className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] md:mx-0 md:px-0">
          {CUTS.map((c) => (
            <button key={c.id} type="button" aria-pressed={cut === c.id} onClick={() => pickCut(c.id)} className={chip(cut === c.id)}>
              {t.guide.cuts[c.id]}
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-end justify-between gap-6 border-b border-fg/10">
          <div role="group" aria-label={t.guide.ageGroup} className="flex gap-6">
            {AGES.map((a) => (
              <button key={a.id} type="button" aria-pressed={age === a.id} onClick={() => pickAge(a.id)} className={tab(age === a.id)}>
                {t.guide.ages[a.id]}
              </button>
            ))}
          </div>
          <div role="group" aria-label={t.guide.unitGroup} className="mb-2 inline-flex rounded-full bg-white p-0.5 ring-1 ring-fg/12">
            {(["in", "cm"] as const).map((u) => (
              <button
                key={u}
                type="button"
                aria-pressed={unit === u}
                onClick={() => pickUnit(u)}
                className={`min-h-9 min-w-11 rounded-full px-3 text-sm font-semibold transition-colors duration-150 ${
                  unit === u ? "bg-fg text-white" : "text-fg-muted hover:text-fg"
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-16">
        {/* The jersey with this size's measurements on it; stays beside the table on large screens */}
        <figure className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <div className="rounded-[1.25rem] bg-surface px-4 py-6 sm:px-8 sm:py-8">
              <div className="mx-auto max-w-[460px]">
                <MeasureDiagram
                  cut={cut}
                  unit={unit}
                  active={active}
                  values={{ chest: measure(row.chest, unit), length: measure(row.length, unit), sleeve: measure(row.sleeve, unit) }}
                />
              </div>
            </div>
            <figcaption className="mt-4 text-sm text-fg-muted" aria-live="polite">
              {t.guide.sizeCaption(row.size, measure(row.chest, unit), measure(row.chest * 2, unit), unit)}
            </figcaption>
          </div>
        </figure>

        <div className="lg:col-span-7">
          <table className="w-full border-collapse text-left" onMouseLeave={() => setActive(null)}>
            <caption className="pb-4 text-left text-sm text-fg-subtle">
              {t.guide.tableCaption(t.guide.cuts[cut], t.guide.ages[age], unitWord)}
            </caption>
            <thead>
              <tr className="border-b border-fg/15">
                <th scope="col" className="py-3 pl-4 text-sm font-semibold" onMouseEnter={() => setActive(null)}>
                  {t.guide.size}
                </th>
                {COLUMNS.map((c) => (
                  <th
                    key={c}
                    scope="col"
                    onMouseEnter={() => setActive(c)}
                    className={`py-3 pr-4 text-right text-sm font-semibold transition-colors duration-150 ${active === c ? "text-primary-text" : ""}`}
                  >
                    {t.guide[c]}
                  </th>
                ))}
              </tr>
            </thead>
            {/* Keyed by chart so a new chart fades in */}
            <tbody key={`${cut}-${age}`} className="animate-[fade-in_200ms_var(--ease-enter)]">
              {rows.map((r) => {
                const on = r.size === row.size;
                return (
                  <tr
                    key={r.size}
                    onClick={() => setSize(r.size)}
                    className={`cursor-pointer border-b border-fg/8 transition-colors duration-150 ${on ? "bg-surface" : "hover:bg-surface/60"}`}
                  >
                    <th scope="row" className="relative p-0 font-semibold">
                      {/* The chosen size is marked with a blue bar on its left edge */}
                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-0 left-0 w-0.5 bg-primary transition-opacity duration-150 ${on ? "opacity-100" : "opacity-0"}`}
                      />
                      <button type="button" aria-pressed={on} onClick={() => setSize(r.size)} className="flex min-h-11 w-full items-center pl-4 text-left tabular-nums">
                        {r.size}
                      </button>
                    </th>
                    {COLUMNS.map((c) => (
                      <td
                        key={c}
                        onMouseEnter={() => setActive(c)}
                        className={`py-2 pr-4 text-right tabular-nums ${on ? "text-fg" : "text-fg-muted"}`}
                      >
                        {measure(r[c], unit)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="mt-5 flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between">
            {/* Only a picture that matches these numbers is offered */}
            {picture ? (
              <a
                href={picture}
                download
                // An uploaded picture lives on Supabase, where browsers open it instead of saving it
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-fg underline-offset-4 transition-colors duration-150 hover:text-primary-text hover:underline"
              >
                {t.guide.saveChart}
              </a>
            ) : (
              <span />
            )}
            {unit === "cm" && <p className="text-fg-subtle">{t.guide.cmNote}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
