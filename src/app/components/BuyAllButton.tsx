"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { checkout, CheckoutActionState } from "@/app/actions/cart/checkout";
import { useCartContext } from "../CartContextProvider";

const initialState: CheckoutActionState = {};

export const BuyAllButton = ({ disabled = false }: { disabled?: boolean }) => {
  const cart = useCartContext();
  const [state, formAction, isPending] = useActionState(checkout, initialState);

  useEffect(() => {
    if (state.error) {
      toast.error(state.error);
    }
  }, [state.error]);

  return (
    <form action={formAction} className="space-y-3">
      <input
        type="hidden"
        name="cartProducts"
        value={JSON.stringify(
          cart.map((p) => ({
            id: p.id,
            quantity: p.quantity,
          })),
        )}
      />

      {state.error && (
        <p
          role="alert"
          className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
        >
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={disabled || isPending || cart.length === 0}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-6 rounded-lg shadow-md hover:shadow-lg transition-colors duration-200"
      >
        {isPending ? "Starting Checkout..." : "Check Out"}
      </button>
    </form>
  );
};
