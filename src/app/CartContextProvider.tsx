"use client";
import {
  useContext,
  useState,
  createContext,
  ReactNode,
  useEffect,
  useCallback,
} from "react";
import { CartItem } from "../types/types";
import { toast } from "sonner";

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
};

export const CartContext = createContext<CartItem[]>([]);
export const CartDispatchContext = createContext<CartDispatch | undefined>(
  undefined,
);

function readInitialCart(): CartItem[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const storedCart = window.localStorage.getItem("cart");
    if (!storedCart) return [];
    const parsed = JSON.parse(storedCart);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const CartContextProvider = ({ children }: { children: ReactNode }) => {
  const [cart, setCart] = useState<CartItem[]>(readInitialCart);

  useEffect(() => {
    try {
      localStorage.setItem("cart", JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const addProductToCart = useCallback(
    (
      productId: string,
      stripePriceId?: string,
      options?: CartAddOptions,
    ) => {
      try {
        const maxStock = options?.maxStock;
        const minOrderQty = Math.max(1, options?.minOrderQuantity ?? 1);

        if (typeof maxStock === "number" && maxStock <= 0) {
          toast.error("This product is currently out of stock.");
          return;
        }

        let limitExceeded = false;
        setCart((prevCart) => {
          const existingItem = prevCart.find((item) => item.id === productId);
          if (existingItem) {
            const nextQty = existingItem.quantity + 1;
            if (typeof maxStock === "number" && nextQty > maxStock) {
              limitExceeded = true;
              return prevCart;
            }
            return prevCart.map((item) =>
              item.id === productId
                ? {
                    ...item,
                    stripePriceId: stripePriceId ?? item.stripePriceId,
                    quantity: nextQty,
                  }
                : item,
            );
          }

          const initialQty =
            typeof maxStock === "number"
              ? Math.min(minOrderQty, maxStock)
              : minOrderQty;

          return [
            ...prevCart,
            { id: productId, stripePriceId, quantity: initialQty },
          ];
        });

        if (limitExceeded) {
          toast.error("Cannot add more items than available in stock.");
        } else {
          toast.success("Product added to cart successfully.");
        }
      } catch (err) {
        console.error("err", err);
        toast.error(
          "An error occurred. The product could not be added to the cart.",
        );
      }
    },
    [],
  );

  const clearCart = useCallback((silent = false) => {
    try {
      setCart([]);
      localStorage.removeItem("cart");
      if (!silent) {
        toast.success("Cart cleared successfully.");
      }
    } catch (err) {
      console.error(err);
      if (!silent) {
        toast.error("Failed to clear the cart.");
      }
    }
  }, []);

  const removeProductToCart = useCallback((productId: string) => {
    try {
      setCart((prevCart) =>
        prevCart
          .map((item) =>
            item.id === productId
              ? { ...item, quantity: item.quantity - 1 }
              : item,
          )
          .filter((item) => item.quantity > 0),
      );
      toast.success("Product removed from cart.");
    } catch (err) {
      console.error(err);
      toast.error("Failed to remove product.");
    }
  }, []);

  const increaseProductQuantity = useCallback(
    (productId: string, maxStock?: number) => {
      try {
        let limitExceeded = false;
        setCart((prevCart) =>
          prevCart
            .map((item) => {
              if (item.id !== productId) return item;
              if (typeof maxStock === "number" && item.quantity + 1 > maxStock) {
                limitExceeded = true;
                return item;
              }
              return { ...item, quantity: item.quantity + 1 };
            })
            .filter((item) => item.quantity > 0),
        );
        if (limitExceeded) {
          toast.error("Maximum available stock reached.");
        } else {
          toast.success("Product quantity increased.");
        }
      } catch (err) {
        console.error(err);
        toast.error("Failed to increase product quantity.");
      }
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
        }}
      >
        {children}
      </CartDispatchContext.Provider>
    </CartContext.Provider>
  );
};

export const useCartContext = () => useContext(CartContext);
export const useCartDispatchContext = () => useContext(CartDispatchContext);
