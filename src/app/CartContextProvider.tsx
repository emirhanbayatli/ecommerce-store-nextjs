"use client";
import {
  useContext,
  createContext,
  ReactNode,
  useCallback,
  useSyncExternalStore,
} from "react";
import { toast } from "sonner";
import { CartItem } from "@/types/types";
import { logger } from "@/utils/logger";

export interface CartAddOptions {
  minOrderQuantity?: number;
  maxStock?: number;
}

type CartDispatch = {
  addProductToCart: (
    productId: string,
    stripePriceId?: string,
    options?: CartAddOptions,
  ) => void;
  clearCart: (silent?: boolean) => void;
  removeProductToCart: (productId: string) => void;
  increaseProductQuantity: (productId: string, maxStock?: number) => void;
  pruneInvalidCartItems: (validProductIds: Set<string>) => number;
};

const STORAGE_KEY = "cart";
const EMPTY_CART: CartItem[] = [];

let memoryCart: CartItem[] | null = null;
const listeners = new Set<() => void>();

function readCartFromStorage(): CartItem[] {
  if (typeof window === "undefined") {
    return EMPTY_CART;
  }
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return EMPTY_CART;
    }
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      return EMPTY_CART;
    }
    return parsed.filter(
      (item): item is CartItem =>
        Boolean(item) &&
        typeof item.id === "string" &&
        Number.isFinite(Number(item.quantity)) &&
        Number(item.quantity) > 0,
    );
  } catch (error) {
    logger.warn("CartContext", "Failed to read cart from localStorage", error);
    return EMPTY_CART;
  }
}

function getCartSnapshot(): CartItem[] {
  if (memoryCart === null) {
    memoryCart = readCartFromStorage();
  }
  return memoryCart;
}

function getServerCartSnapshot(): CartItem[] {
  return EMPTY_CART;
}

function emitCartChange() {
  for (const listener of listeners) {
    listener();
  }
}

function writeCart(nextCart: CartItem[]) {
  memoryCart = nextCart;
  if (typeof window !== "undefined") {
    try {
      if (nextCart.length === 0) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextCart));
      }
    } catch (error) {
      logger.warn(
        "CartContext",
        "Failed to persist cart to localStorage",
        error,
      );
    }
  }
  emitCartChange();
}

function subscribeCart(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      memoryCart = readCartFromStorage();
      emitCartChange();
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

export const CartContext = createContext<CartItem[]>(EMPTY_CART);
export const CartDispatchContext = createContext<CartDispatch | undefined>(
  undefined,
);

export const CartContextProvider = ({ children }: { children: ReactNode }) => {
  const cart = useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    getServerCartSnapshot,
  );

  const addProductToCart = useCallback(
    (
      productId: string,
      stripePriceId?: string,
      options?: CartAddOptions,
    ) => {
      try {
        const current = getCartSnapshot();
        const maxStock = options?.maxStock;
        const minOrderQty = Math.max(1, options?.minOrderQuantity ?? 1);

        if (typeof maxStock === "number" && maxStock <= 0) {
          toast.error("This product is currently out of stock.");
          return;
        }

        const existingItem = current.find((item) => item.id === productId);
        if (existingItem) {
          const nextQty = existingItem.quantity + 1;
          if (typeof maxStock === "number" && nextQty > maxStock) {
            toast.error("Cannot add more items than available in stock.");
            return;
          }
          const updated = current.map((item) =>
            item.id === productId
              ? {
                  ...item,
                  stripePriceId: stripePriceId ?? item.stripePriceId,
                  quantity: nextQty,
                }
              : item,
          );
          writeCart(updated);
          toast.success("Product added to cart successfully.");
          return;
        }

        const initialQty =
          typeof maxStock === "number"
            ? Math.min(minOrderQty, maxStock)
            : minOrderQty;

        writeCart([
          ...current,
          { id: productId, stripePriceId, quantity: initialQty },
        ]);
        toast.success("Product added to cart successfully.");
      } catch (err) {
        logger.error("CartContext", "Failed to add product to cart", err);
        toast.error(
          "An error occurred. The product could not be added to the cart.",
        );
      }
    },
    [],
  );

  const clearCart = useCallback((silent = false) => {
    try {
      writeCart(EMPTY_CART);
      if (!silent) {
        toast.success("Cart cleared successfully.");
      }
    } catch (err) {
      logger.error("CartContext", "Failed to clear cart", err);
      if (!silent) {
        toast.error("Failed to clear the cart.");
      }
    }
  }, []);

  const removeProductToCart = useCallback((productId: string) => {
    try {
      const current = getCartSnapshot();
      const updated = current
        .map((item) =>
          item.id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        )
        .filter((item) => item.quantity > 0);
      writeCart(updated);
      toast.success("Product removed from cart.");
    } catch (err) {
      logger.error("CartContext", "Failed to remove product from cart", err);
      toast.error("Failed to remove product.");
    }
  }, []);

  const increaseProductQuantity = useCallback(
    (productId: string, maxStock?: number) => {
      try {
        const current = getCartSnapshot();
        const target = current.find((item) => item.id === productId);
        if (!target) {
          return;
        }
        if (typeof maxStock === "number" && target.quantity + 1 > maxStock) {
          toast.error("Maximum available stock reached.");
          return;
        }
        const updated = current.map((item) =>
          item.id === productId
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
        writeCart(updated);
        toast.success("Product quantity increased.");
      } catch (err) {
        logger.error("CartContext", "Failed to increase quantity", err);
        toast.error("Failed to increase product quantity.");
      }
    },
    [],
  );

  const pruneInvalidCartItems = useCallback(
    (validProductIds: Set<string>): number => {
      const current = getCartSnapshot();
      const filtered = current.filter((item) => validProductIds.has(item.id));
      const removedCount = current.length - filtered.length;
      if (removedCount > 0) {
        writeCart(filtered);
      }
      return removedCount;
    },
    [],
  );

  return (
    <CartContext.Provider value={cart}>
      <CartDispatchContext.Provider
        value={{
          addProductToCart,
          removeProductToCart,
          increaseProductQuantity,
          clearCart,
          pruneInvalidCartItems,
        }}
      >
        {children}
      </CartDispatchContext.Provider>
    </CartContext.Provider>
  );
};

export const useCartContext = () => useContext(CartContext);
export const useCartDispatchContext = () => useContext(CartDispatchContext);
