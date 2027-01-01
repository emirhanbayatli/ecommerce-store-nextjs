"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import { logger } from "@/utils/logger";

export type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (next: Theme) => void;
}

const STORAGE_KEY = "theme";
const COOKIE_NAME = "NEXT_THEME";
const listeners = new Set<() => void>();
let memoryTheme: Theme | null = null;

function readThemeFromClient(fallback: Theme): Theme {
  if (typeof window === "undefined") {
    return fallback;
  }
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "dark" || stored === "light") {
      return stored;
    }
    const cookieMatch = document.cookie
      .split("; ")
      .find((entry) => entry.startsWith(`${COOKIE_NAME}=`));
    if (cookieMatch) {
      const value = cookieMatch.split("=")[1];
      if (value === "dark" || value === "light") {
        return value;
      }
    }
    if (document.documentElement.classList.contains("dark")) {
      return "dark";
    }
  } catch (error) {
    logger.warn("ThemeContext", "Failed to read theme preference", error);
  }
  return fallback;
}

function emitThemeChange() {
  for (const listener of listeners) {
    listener();
  }
}

function writeTheme(next: Theme) {
  memoryTheme = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.cookie = `${COOKIE_NAME}=${next}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
      document.documentElement.classList.toggle("dark", next === "dark");
    } catch (error) {
      logger.warn("ThemeContext", "Failed to persist theme preference", error);
    }
  }
  emitThemeChange();
}

function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      memoryTheme = readThemeFromClient("light");
      emitThemeChange();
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

const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  toggleTheme: () => {},
  setTheme: () => {},
});

export function ThemeContextProvider({
  children,
  initialTheme = "light",
}: {
  children: ReactNode;
  initialTheme?: Theme;
}) {
  const getSnapshot = useCallback(() => {
    if (memoryTheme === null) {
      memoryTheme = readThemeFromClient(initialTheme);
    }
    return memoryTheme;
  }, [initialTheme]);

  const getServerSnapshot = useCallback(() => initialTheme, [initialTheme]);

  const theme = useSyncExternalStore(
    subscribeTheme,
    getSnapshot,
    getServerSnapshot,
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const setTheme = useCallback((next: Theme) => {
    writeTheme(next);
  }, []);

  const toggleTheme = useCallback(() => {
    const current = readThemeFromClient(initialTheme);
    writeTheme(current === "dark" ? "light" : "dark");
  }, [initialTheme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeContext() {
  return useContext(ThemeContext);
}
