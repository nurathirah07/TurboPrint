import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { DICTIONARIES } from "./dictionaries";
import { LOCALE_COOKIE, isLocale, localeFromAcceptLanguage, type Locale } from "./locales";

/**
 * The language for this request: the visitor's saved choice (the switch's cookie), otherwise
 * their browser's language. Once per request. Every public page is rendered per request
 * (the site layout is force-dynamic), so one visitor's language is never served to another.
 */
export const getLocale = cache(async (): Promise<Locale> => {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(saved)) return saved;
  return localeFromAcceptLanguage((await headers()).get("accept-language"));
});

/** The words for this request's language */
export const getDictionary = cache(async () => DICTIONARIES[await getLocale()]);
