"use client";

import { createContext, use } from "react";
import { DICTIONARIES, type Dictionary } from "./dictionaries";
import { DEFAULT_LOCALE, type Locale } from "./locales";

type I18n = { locale: Locale; t: Dictionary };

const I18nContext = createContext<I18n>({ locale: DEFAULT_LOCALE, t: DICTIONARIES[DEFAULT_LOCALE] });

/**
 * Gives the browser-side parts of the public site their words. The server decides the language
 * (lib/i18n/server.ts) and passes only its code; the words come from the shared dictionaries,
 * as they include sentences written as functions, which can't be sent from the server.
 */
export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <I18nContext value={{ locale, t: DICTIONARIES[locale] }}>{children}</I18nContext>;
}

/** The current language and its words, in a client component */
export const useI18n = () => use(I18nContext);
