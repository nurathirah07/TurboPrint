import { en, type Dictionary } from "./en";
import type { Locale } from "./locales";
import { ms } from "./ms";

/** Every language's words, by locale. Shared by the server and the browser (no server-only parts). */
export const DICTIONARIES: Record<Locale, Dictionary> = { en, ms };

export type { Dictionary };
