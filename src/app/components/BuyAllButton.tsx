"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { toast } from "sonner";
import { checkout, CheckoutActionState } from "@/app/actions/cart/checkout";
import { useAuthContext } from "../AuthContextProvider";
import { useCartContext } from "../CartContextProvider";
import { useLocaleContext } from "../LocaleContextProvider";

const initialState: CheckoutActionState = {};

export const BuyAllButton = ({ disabled = false }: { disabled?: boolean }) => {
  const router = useRouter();
  const auth = useAuthContext();
  const cart = useCartContext();
  const { t } = useLocaleContext();
  const [state, formAction, isPending] = useActionState(checkout, initialState);

  useEffect(() => {
    if (state.requiresAuth) {
      toast.error(state.error ?? t("cart.signInToCheckout"));
      router.push("/user/signIn?redirect=/cart");
      return;
    }
    if (state.error) {
      toast.error(state.error);
    }
  }, [state.error, state.requiresAuth, router, t]);

  if (!auth.loading && !auth.user) {
    return (
      <div className="space-y-2">
        <Link
          href="/user/signIn?redirect=/cart"
          className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 px-6 rounded-xl shadow-md transition-colors duration-200"
        >
          <LogIn size={17} aria-hidden="true" />
          {t("cart.signInToCheckout")}
        </Link>
        <p className="text-xs text-center text-gray-500 dark:text-zinc-400">
          {t("cart.signInToCheckoutHint")}
        </p>
      </div>
    );
  }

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
          className="text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2"
        >
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={disabled || isPending || cart.length === 0 || auth.loading}
        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-6 rounded-xl shadow-md hover:shadow-lg transition-colors duration-200 cursor-pointer"
      >
        {isPending ? t("cart.startingCheckout") : t("cart.checkOut")}
      </button>
    </form>
  );
};
