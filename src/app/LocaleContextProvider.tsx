"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  Locale,
  TranslationKey,
  normalizeLocale,
  translate,
} from "@/i18n";
import { logger } from "@/utils/logger";

interface LocaleContextType {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: (key: TranslationKey) => string;
}

const STORAGE_KEY = "locale";
const listeners = new Set<() => void>();
let memoryLocale: Locale | null = null;

function readLocaleFromClient(fallback: Locale): Locale {
  if (typeof window === "undefined") {
    return fallback;
  }
  try {
    const cookieMatch = document.cookie
      .split("; ")
      .find((entry) => entry.startsWith(`${LOCALE_COOKIE_NAME}=`));
    if (cookieMatch) {
      return normalizeLocale(cookieMatch.split("=")[1]);
    }
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "tr" || stored === "en") {
      return stored;
    }
  } catch (error) {
    logger.warn("LocaleContext", "Failed to read locale", error);
  }
  return fallback;
}

function emitLocaleChange() {
  for (const listener of listeners) {
    listener();
  }
}

function writeLocale(next: Locale) {
  memoryLocale = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.cookie = `${LOCALE_COOKIE_NAME}=${next}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
      document.documentElement.lang = next;
    } catch (error) {
      logger.warn("LocaleContext", "Failed to persist locale", error);
    }
  }
  emitLocaleChange();
}

function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      memoryLocale = readLocaleFromClient(DEFAULT_LOCALE);
      emitLocaleChange();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

const LocaleContext = createContext<LocaleContextType>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  toggleLocale: () => {},
  t: (key) => translate(DEFAULT_LOCALE, key),
});

export function LocaleContextProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
}: {
  children: ReactNode;
  initialLocale?: Locale;
}) {
  const router = useRouter();

  const getSnapshot = useCallback(() => {
    if (memoryLocale === null) {
      memoryLocale = readLocaleFromClient(initialLocale);
    }
    return memoryLocale;
  }, [initialLocale]);

  const getServerSnapshot = useCallback(() => initialLocale, [initialLocale]);

  const locale = useSyncExternalStore(
    subscribeLocale,
    getSnapshot,
    getServerSnapshot,
  );

  const setLocale = useCallback(
    (next: Locale) => {
      writeLocale(next);
      router.refresh();
    },
    [router],
  );

  const toggleLocale = useCallback(() => {
    const current = readLocaleFromClient(initialLocale);
    const next: Locale = current === "en" ? "tr" : "en";
    writeLocale(next);
    router.refresh();
  }, [initialLocale, router]);

  const t = useCallback((key: TranslationKey) => translate(locale, key), [locale]);

  return (
    <LocaleContext.Provider value={{ locale, setLocale, toggleLocale, t }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocaleContext() {
  return useContext(LocaleContext);
}
