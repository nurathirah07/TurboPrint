"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useI18n } from "@/lib/i18n/client";
import { LOCALES, LOCALE_COOKIE, LOCALE_INFO, type Locale } from "@/lib/i18n/locales";
import { addTransitionType } from "@/lib/view-transition";

/** Saves the choice for a year and updates <html lang> straight away (the page text follows on refresh) */
function rememberLocale(next: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.lang = LOCALE_INFO[next].htmlLang;
}

/**
 * EN | BM switch (DESIGN.md, Revision 13). Same pill as the Jersey Guide's in / cm toggle.
 * Choosing a language saves it for a year (cookie) and redraws the page in place: the server
 * renders it again in the new language, without a full reload or losing the scroll position.
 * Each option reads out its language's own name ("English", "Bahasa Melayu").
 */
export function LanguageSwitch({ dark = false, className = "" }: { dark?: boolean; className?: string }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const choose = (next: Locale) => {
    if (next === locale) return;
    rememberLocale(next);
    // Tagged, so the page crossfades into the other language (PageTransition, "lang-swap")
    startTransition(() => {
      addTransitionType("lang-swap");
      router.refresh();
    });
  };

  return (
    <div
      role="group"
      aria-label={t.language.group}
      aria-busy={pending || undefined}
      className={`inline-flex rounded-full p-0.5 ring-1 transition-opacity duration-150 ${pending ? "opacity-60" : ""} ${
        dark ? "bg-white/10 ring-white/30" : "bg-white ring-fg/12"
      } ${className}`}
    >
      {LOCALES.map((code) => {
        const on = code === locale;
        return (
          <button
            key={code}
            type="button"
            lang={LOCALE_INFO[code].htmlLang}
            aria-label={`${LOCALE_INFO[code].short}, ${LOCALE_INFO[code].name}`}
            aria-pressed={on}
            onClick={() => choose(code)}
            className={`min-h-9 min-w-10 rounded-full px-2.5 text-xs font-semibold tracking-wide transition-colors duration-150 ${
              on
                ? dark ? "bg-white text-fg" : "bg-fg text-white"
                : dark ? "text-white/75 hover:text-white" : "text-fg-muted hover:text-fg"
            }`}
          >
            {LOCALE_INFO[code].short}
          </button>
        );
      })}
    </div>
  );
}
