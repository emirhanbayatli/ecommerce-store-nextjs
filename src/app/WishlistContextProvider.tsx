"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import { toast } from "sonner";
import {
  getWishlistAction,
  toggleWishlistServerAction,
} from "@/app/actions/user/wishlist";
import { logger } from "@/utils/logger";
import { useAuthContext } from "./AuthContextProvider";

interface WishlistContextType {
  wishlist: string[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => void;
}

const STORAGE_KEY = "wishlist";
const EMPTY_WISHLIST: string[] = [];

let memoryWishlist: string[] | null = null;
const listeners = new Set<() => void>();

function readWishlistFromStorage(): string[] {
  if (typeof window === "undefined") {
    return EMPTY_WISHLIST;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return EMPTY_WISHLIST;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return EMPTY_WISHLIST;
    }
    return Array.from(
      new Set(
        parsed.filter(
          (item): item is string =>
            typeof item === "string" && item.trim().length > 0,
        ),
      ),
    );
  } catch (error) {
    logger.warn(
      "WishlistContext",
      "Failed to read wishlist from localStorage",
      error,
    );
    return EMPTY_WISHLIST;
  }
}

function getWishlistSnapshot(): string[] {
  if (memoryWishlist === null) {
    memoryWishlist = readWishlistFromStorage();
  }
  return memoryWishlist;
}

function getServerWishlistSnapshot(): string[] {
  return EMPTY_WISHLIST;
}

function emitWishlistChange() {
  for (const listener of listeners) {
    listener();
  }
}

function writeWishlist(next: string[]) {
  const unique = Array.from(new Set(next));
  memoryWishlist = unique;
  if (typeof window !== "undefined") {
    try {
      if (unique.length === 0) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(unique));
      }
    } catch (error) {
      logger.warn(
        "WishlistContext",
        "Failed to persist wishlist to localStorage",
        error,
      );
    }
  }
  emitWishlistChange();
}

function subscribeWishlist(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      memoryWishlist = readWishlistFromStorage();
      emitWishlistChange();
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

const WishlistContext = createContext<WishlistContextType>({
  wishlist: EMPTY_WISHLIST,
  isWishlisted: () => false,
  toggleWishlist: () => {},
});

export function WishlistContextProvider({ children }: { children: ReactNode }) {
  const { user } = useAuthContext();
  const wishlist = useSyncExternalStore(
    subscribeWishlist,
    getWishlistSnapshot,
    getServerWishlistSnapshot,
  );

  useEffect(() => {
    const uid = user?.id;
    if (!uid) {
      return;
    }

    let cancelled = false;
    async function syncFromServer() {
      try {
        const remote = await getWishlistAction();
        if (cancelled || remote.length === 0) {
          return;
        }
        const local = getWishlistSnapshot();
        const merged = Array.from(new Set([...local, ...remote]));
        if (merged.length !== local.length) {
          writeWishlist(merged);
        }
      } catch (error) {
        logger.warn(
          "WishlistContext",
          "Failed to sync wishlist from server",
          error,
        );
      }
    }

    syncFromServer();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const isWishlisted = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist],
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      const cleanId = productId.trim();
      if (!cleanId) {
        return;
      }
      const current = getWishlistSnapshot();
      const exists = current.includes(cleanId);
      const next = exists
        ? current.filter((id) => id !== cleanId)
        : [...current, cleanId];

      writeWishlist(next);
      toast.success(
        exists ? "Removed from wishlist." : "Added to your wishlist.",
      );

      if (user?.id) {
        void toggleWishlistServerAction(cleanId).then((res) => {
          if (res.success && Array.isArray(res.wishlist)) {
            writeWishlist(res.wishlist);
          }
        });
      }
    },
    [user?.id],
  );

  return (
    <WishlistContext.Provider
      value={{ wishlist, isWishlisted, toggleWishlist }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlistContext() {
  return useContext(WishlistContext);
}
