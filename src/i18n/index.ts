import { en } from "./en";
import { tr } from "./tr";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  Locale,
  TranslationDictionary,
  TranslationKey,
} from "./types";

const dictionaries: Record<Locale, TranslationDictionary> = {
  en,
  tr,
};

export function normalizeLocale(raw: string | undefined | null): Locale {
  if (raw === "tr" || raw === "en") {
    return raw;
  }
  return DEFAULT_LOCALE;
}

export function translate(locale: Locale, key: TranslationKey): string {
  return dictionaries[locale]?.[key] ?? dictionaries.en[key] ?? key;
}

export { DEFAULT_LOCALE, LOCALE_COOKIE_NAME };
export type { Locale, TranslationKey };
