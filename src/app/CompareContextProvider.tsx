"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useSyncExternalStore,
} from "react";
import { toast } from "sonner";
import { logger } from "@/utils/logger";

interface CompareContextType {
  compareIds: string[];
  isCompared: (productId: string) => boolean;
  toggleCompare: (productId: string) => void;
  clearCompare: () => void;
}

const STORAGE_KEY = "compare_products";
const MAX_COMPARE = 4;
const EMPTY_COMPARE: string[] = [];

let memoryCompare: string[] | null = null;
const listeners = new Set<() => void>();

function readCompare(): string[] {
  if (typeof window === "undefined") {
    return EMPTY_COMPARE;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return EMPTY_COMPARE;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return EMPTY_COMPARE;
    }
    return parsed
      .filter((id): id is string => typeof id === "string" && id.trim().length > 0)
      .slice(0, MAX_COMPARE);
  } catch (error) {
    logger.warn("CompareContext", "Failed to read compare list", error);
    return EMPTY_COMPARE;
  }
}

function getSnapshot(): string[] {
  if (memoryCompare === null) {
    memoryCompare = readCompare();
  }
  return memoryCompare;
}

function getServerSnapshot(): string[] {
  return EMPTY_COMPARE;
}

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function writeCompare(next: string[]) {
  memoryCompare = next;
  if (typeof window !== "undefined") {
    try {
      if (next.length === 0) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
    } catch (error) {
      logger.warn("CompareContext", "Failed to persist compare list", error);
    }
  }
  emitChange();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      memoryCompare = readCompare();
      emitChange();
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

const CompareContext = createContext<CompareContextType>({
  compareIds: EMPTY_COMPARE,
  isCompared: () => false,
  toggleCompare: () => {},
  clearCompare: () => {},
});

export function CompareContextProvider({ children }: { children: ReactNode }) {
  const compareIds = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const isCompared = useCallback(
    (productId: string) => compareIds.includes(productId),
    [compareIds],
  );

  const toggleCompare = useCallback((productId: string) => {
    const cleanId = productId.trim();
    if (!cleanId) {
      return;
    }
    const current = getSnapshot();
    if (current.includes(cleanId)) {
      writeCompare(current.filter((id) => id !== cleanId));
      toast.success("Removed from comparison.");
      return;
    }
    if (current.length >= MAX_COMPARE) {
      toast.error(`You can compare up to ${MAX_COMPARE} products at once.`);
      return;
    }
    writeCompare([...current, cleanId]);
    toast.success("Added to comparison.");
  }, []);

  const clearCompare = useCallback(() => {
    writeCompare(EMPTY_COMPARE);
  }, []);

  return (
    <CompareContext.Provider
      value={{ compareIds, isCompared, toggleCompare, clearCompare }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompareContext() {
  return useContext(CompareContext);
}
