"use client";

import { checkout } from "@/app/actions/cart/checkout";
import { useCartContext } from "../CartContextProvider";

export const BuyAllButton = ({ disabled = false }: { disabled?: boolean }) => {
  const cart = useCartContext();

  return (
    <form action={checkout}>
      <input
        type="hidden"
        name="cartProducts"
        value={JSON.stringify(
          cart.map((p) => ({
            id: p.id,
            stripePriceId: p.stripePriceId,
            quantity: p.quantity,
          })),
        )}
      />

      <button
        type="submit"
        disabled={disabled || cart.length === 0}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-6 rounded-lg shadow-md hover:shadow-lg transition-colors duration-200"
      >
        Check Out
      </button>
    </form>
  );
};
