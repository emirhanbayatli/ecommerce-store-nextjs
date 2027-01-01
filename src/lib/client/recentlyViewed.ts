"use client";

import { useSyncExternalStore } from "react";
import { logger } from "@/utils/logger";

const STORAGE_KEY = "recently_viewed";
const MAX_ITEMS = 8;
const EMPTY_LIST: string[] = [];

let memoryIds: string[] | null = null;
const listeners = new Set<() => void>();

function readRecentlyViewed(): string[] {
  if (typeof window === "undefined") {
    return EMPTY_LIST;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return EMPTY_LIST;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return EMPTY_LIST;
    }
    return parsed
      .filter((id): id is string => typeof id === "string" && id.trim().length > 0)
      .slice(0, MAX_ITEMS);
  } catch (error) {
    logger.warn("recentlyViewed", "Failed to read recently viewed", error);
    return EMPTY_LIST;
  }
}

function getSnapshot(): string[] {
  if (memoryIds === null) {
    memoryIds = readRecentlyViewed();
  }
  return memoryIds;
}

function getServerSnapshot(): string[] {
  return EMPTY_LIST;
}

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

export function recordProductView(productId: string) {
  const cleanId = productId.trim();
  if (!cleanId || typeof window === "undefined") {
    return;
  }
  const current = getSnapshot();
  const next = [cleanId, ...current.filter((id) => id !== cleanId)].slice(
    0,
    MAX_ITEMS,
  );
  memoryIds = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    logger.warn("recentlyViewed", "Failed to save recently viewed", error);
  }
  emitChange();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      memoryIds = readRecentlyViewed();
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

export function useRecentlyViewed(): string[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
