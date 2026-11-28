/**
 * The one list of languages the public website speaks (DESIGN.md, Revision 13). Everything else
 * (the switch, the server, the dictionaries, <html lang>) reads it from here.
 */
export const LOCALES = ["en", "ms"] as const;
export type Locale = (typeof LOCALES)[number];

/** Used when the visitor has made no choice and their browser asks for neither language */
export const DEFAULT_LOCALE: Locale = "en";

/** Remembers the visitor's choice for a year (set by the language switch) */
export const LOCALE_COOKIE = "lang";

/** What the switch shows (short) and reads out (the language's own name), and the <html lang> code */
export const LOCALE_INFO: Record<Locale, { short: string; name: string; htmlLang: string }> = {
  en: { short: "EN", name: "English", htmlLang: "en" },
  ms: { short: "BM", name: "Bahasa Melayu", htmlLang: "ms" },
};

export const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);

/**
 * First visit: follow the browser's language list ("ms-MY,ms;q=0.9,en;q=0.8"), best match first.
 * Malay in any region (ms, ms-MY, ms-BN…) gets Bahasa Melayu; anything else English.
 */
export function localeFromAcceptLanguage(header: string | null | undefined): Locale {
  if (!header) return DEFAULT_LOCALE;
  const wanted = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { lang: tag.toLowerCase().split("-")[0], q: q ? Number(q.split("=")[1]) || 0 : 1 };
    })
    .filter((w) => w.q > 0)
    .sort((a, b) => b.q - a.q);
  return wanted.map((w) => w.lang).find(isLocale) ?? DEFAULT_LOCALE;
}
