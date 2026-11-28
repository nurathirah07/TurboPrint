"use client";

import { useActionState } from "react";
import { saveSettings } from "@/app/admin/actions";
import type { Settings } from "@/lib/types";

function Field({
  name, label, hint, defaultValue, textarea, placeholder,
}: {
  name: keyof Settings; label: string; hint?: string; defaultValue?: string | null; textarea?: boolean; placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      {textarea ? (
        <textarea id={name} name={name} rows={4} defaultValue={defaultValue ?? ""} placeholder={placeholder} className="input" />
      ) : (
        <input id={name} name={name} defaultValue={defaultValue ?? ""} placeholder={placeholder} className="input" />
      )}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/**
 * The owner's text in both website languages (DESIGN.md, Revision 13): English on the left,
 * Bahasa Melayu on the right (stacked on phones). An empty Malay box shows the English on the
 * Malay website.
 */
function PairField({
  name, label, hint, settings, textarea, rows = 4, placeholder,
}: {
  name: "tagline" | "hero_title" | "hero_subtitle" | "about" | "highlights";
  label: string; hint?: string; settings: Partial<Settings>; textarea?: boolean; rows?: number; placeholder?: string;
}) {
  const malay = `${name}_ms` as const;
  const box = (field: string, value: string | null | undefined, lang: "en" | "ms", tag: string) => (
    <div>
      <label htmlFor={field} className="mb-1 block text-xs font-semibold tracking-wide text-muted uppercase">{tag}</label>
      {textarea ? (
        <textarea id={field} name={field} lang={lang} rows={rows} defaultValue={value ?? ""} placeholder={lang === "en" ? placeholder : undefined} className="input" />
      ) : (
        <input id={field} name={field} lang={lang} defaultValue={value ?? ""} placeholder={lang === "en" ? placeholder : undefined} className="input" />
      )}
    </div>
  );
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {box(name, settings[name], "en", "English")}
        {box(malay, settings[malay], "ms", "Bahasa Melayu")}
      </div>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </fieldset>
  );
}

export function SettingsForm({ settings }: { settings: Partial<Settings> }) {
  const [state, action, pending] = useActionState(saveSettings, undefined);

  return (
    <form action={action} className="space-y-6">
      <section className="space-y-5 rounded-xl border border-line bg-panel p-5 sm:p-6">
        <h2 className="font-semibold">Contact & social media</h2>
        <Field
          name="whatsapp_number"
          label="WhatsApp number"
          defaultValue={settings.whatsapp_number}
          placeholder="012-345 6789"
          hint="Every “Order” button opens a WhatsApp chat with this number."
        />
        <Field
          name="whatsapp_message"
          label="WhatsApp greeting (first line)"
          defaultValue={settings.whatsapp_message}
          placeholder="Hi TurboPrint! Saya nak bertanya berkenaan produk anda (from website)."
          hint="First line of the message on the general WhatsApp buttons. The form is added under it automatically (Sila isi maklumat di bawah, then Nama, Kuantiti baju, Jenis Collar, Tarikh anggaran baju diperlukan), plus “(from website)” if this line doesn’t mention the website. Product buttons name the design instead."
        />
        <Field name="facebook_url" label="Facebook page link" defaultValue={settings.facebook_url} placeholder="https://facebook.com/turboprint" />
      </section>

      <section className="space-y-5 rounded-xl border border-line bg-panel p-5 sm:p-6">
        <h2 className="font-semibold">Brand & home page</h2>
        <p className="text-sm text-muted">
          The website has an English / Bahasa Melayu switch. Type each text in both languages; if a Bahasa Melayu box is
          empty, the Malay website shows the English.
        </p>
        <Field name="brand_name" label="Brand name" defaultValue={settings.brand_name} />
        <PairField name="tagline" label="Tagline" settings={settings} hint="Shown in the footer, and as the big statement on the About page." />
        <PairField
          name="hero_title"
          label="Home page headline"
          settings={settings}
          textarea
          rows={3}
          hint="Press Enter to start a new line on the home page; the last line is written in the script font. With no line breaks, each sentence starts on its own line."
        />
        <PairField name="hero_subtitle" label="Home page sub-headline" settings={settings} textarea rows={3} />
        <PairField
          name="highlights"
          label="Highlights"
          settings={settings}
          textarea
          placeholder={"Full sublimation print\nTeam & bulk orders\nName + number printing\nOrder via WhatsApp"}
          hint="Short facts shown on the About page, under “What we make”. One per line, up to 4. Leave empty to use the examples shown here."
        />
        <PairField
          name="about"
          label="About us"
          settings={settings}
          textarea
          rows={8}
          hint="Its first sentence shows under the title on the About page."
        />
      </section>

      {state?.error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-700">{state.error}</p>}
      {state?.success && <p role="status" className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-4 py-2.5 text-sm text-emerald-700">{state.success}</p>}

      <button type="submit" disabled={pending} className="cut bg-blue px-7 py-3 font-semibold text-white hover:bg-cyan hover:text-ink disabled:opacity-60">
        {pending ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}
