"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { TrashIcon, ShoppingCartIcon } from "@heroicons/react/24/outline";
import { Product } from "@/types/types";
import { CURRENCY_SYMBOL, discountCalculation } from "@/utils/uiUtils";
import { logger } from "@/utils/logger";
import { getProductsByIdsAction } from "../actions/admin/products";
import { Button } from "../components/Button";
import { BuyAllButton } from "../components/BuyAllButton";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { useCartContext, useCartDispatchContext } from "../CartContextProvider";
import { useLocaleContext } from "../LocaleContextProvider";
import {
  AlertDialogTrigger,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../components/ui/alert-dialog";

function CanceledCheckoutNotice() {
  const searchParams = useSearchParams();
  const { t } = useLocaleContext();
  const [dismissed, setDismissed] = useState(false);
  const canceled = searchParams.get("canceled") === "true";

  if (!canceled || dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200 animate-fade-in"
    >
      <span>{t("cart.canceledNotice")}</span>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss notice"
        className="font-semibold text-amber-800 dark:text-amber-300 hover:underline shrink-0 cursor-pointer"
      >
        {t("cart.dismiss")}
      </button>
    </div>
  );
}

export default function Cart() {
  const { t } = useLocaleContext();
  const [products, setProducts] = useState<Product[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const prunedRef = useRef(false);

  const cart = useCartContext();
  const cartDispatch = useCartDispatchContext();
  const router = useRouter();

  if (!cartDispatch) {
    throw new Error(
      "CartDispatchContext is undefined. Make sure your component is wrapped in the CartContextProvider.",
    );
  }

  const {
    removeProductToCart,
    increaseProductQuantity,
    clearCart,
    pruneInvalidCartItems,
  } = cartDispatch;

  const cartIdsKey = cart
    .map((item) => item.id)
    .sort()
    .join(",");

  useEffect(() => {
    if (!cartIdsKey) {
      return;
    }

    const ids = cartIdsKey.split(",");
    let cancelled = false;
    async function loadCartProducts() {
      setError(null);
      try {
        const fetched = await getProductsByIdsAction(ids);
        if (cancelled) return;
        setProducts(fetched);

        if (!prunedRef.current) {
          prunedRef.current = true;
          const validIds = new Set(fetched.map((p) => p.id));
          const removed = pruneInvalidCartItems(validIds);
          if (removed > 0) {
            toast.info(
              removed === 1
                ? "1 unavailable item was removed from your cart."
                : `${removed} unavailable items were removed from your cart.`,
            );
          }
        }
      } catch (err) {
        logger.error("cart/page", "Error loading cart products", err);
        if (!cancelled) {
          setError(
            "Unable to load cart products. Please refresh the page or try again later.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoadedKey(cartIdsKey);
        }
      }
    }

    loadCartProducts();
    return () => {
      cancelled = true;
    };
  }, [cartIdsKey, pruneInvalidCartItems]);

  const loading = Boolean(cartIdsKey && loadedKey !== cartIdsKey);
  const activeProducts = cartIdsKey ? products : [];

  const cartProducts = cart
    .map((item) => {
      const product = activeProducts.find((p) => p.id === item.id);
      return product
        ? {
            ...product,
            quantity: item.quantity,
            totalPrice: product.price * item.quantity,
          }
        : undefined;
    })
    .filter(
      (p): p is Product & { quantity: number; totalPrice: number } =>
        p !== undefined,
    );

  const totalItemCount = cartProducts.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );
  const subTotal = cartProducts.reduce((sum, p) => sum + p.totalPrice, 0);
  const totalPayable = cartProducts.reduce((sum, product) => {
    const discountedPrice = discountCalculation(
      product.price,
      product.discountPercentage,
    );
    return sum + discountedPrice * product.quantity;
  }, 0);
  const totalDiscount = subTotal - totalPayable;

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center my-12 px-4">
        <p className="text-red-600 mb-4" role="alert">
          {error}
        </p>
        <Button label="Browse Products" onClick={() => router.push("/products")} />
      </div>
    );
  }

  if (cartProducts.length === 0) {
    return (
      <div className="container mx-auto px-4 my-12 max-w-2xl">
        <Suspense fallback={null}>
          <CanceledCheckoutNotice />
        </Suspense>
        <div className="text-center my-20 flex flex-col items-center">
          <ShoppingCartIcon className="w-16 h-16 mx-auto text-gray-300 dark:text-zinc-600" />
          <h2 className="mt-4 text-2xl font-semibold text-gray-800 dark:text-zinc-100">
            {t("cart.empty")}
          </h2>
          <p className="mt-2 text-gray-500 dark:text-zinc-400">
            {t("cart.emptyHint")}
          </p>
          <div className="mt-6">
            <Button
              label={t("cart.startShopping")}
              onClick={() => router.push("/")}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 dark:bg-zinc-950 min-h-screen py-6 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Suspense fallback={null}>
          <CanceledCheckoutNotice />
        </Suspense>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-50 mb-6">
          {t("cart.myCart")} ({totalItemCount})
        </h1>
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
          <div className="lg:w-2/3">
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 shadow-sm overflow-hidden">
              <ul className="divide-y divide-gray-200 dark:divide-zinc-800">
                {cartProducts.map((product) => (
                  <li
                    key={product.id}
                    className="flex flex-col sm:flex-row items-center p-4 sm:p-5 gap-4"
                  >
                    <div className="flex-shrink-0">
                      <Image
                        src={product.images[0] ?? "/error-image.png"}
                        alt={product.title}
                        width={100}
                        height={100}
                        className="rounded-xl object-contain bg-gray-50 dark:bg-zinc-800/60 p-2 w-24 h-24"
                      />
                    </div>

                    <div className="flex-grow min-w-0 text-center sm:text-left">
                      <h3 className="font-semibold text-gray-900 dark:text-zinc-100">
                        {product.title}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
                        {product.stock > 0
                          ? `${product.stock} ${t("cart.inStockCount")}`
                          : t("product.outOfStock")}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeProductToCart(product.id)}
                        aria-label={`Remove ${product.title} from cart`}
                        className="sm:hidden mt-2 text-xs font-semibold text-rose-500 hover:text-rose-700 cursor-pointer"
                      >
                        {t("cart.remove")}
                      </button>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4 my-1 sm:my-0">
                      <div className="flex items-center border border-gray-300 dark:border-zinc-700 rounded-xl overflow-hidden bg-gray-50 dark:bg-zinc-950">
                        <button
                          type="button"
                          onClick={() => removeProductToCart(product.id)}
                          aria-label={`Decrease quantity of ${product.title}`}
                          className="min-w-9 h-9 text-gray-700 dark:text-zinc-200 hover:bg-gray-200 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                        >
                          -
                        </button>
                        <span className="px-3 text-sm font-semibold text-center text-gray-900 dark:text-zinc-100">
                          {product.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            increaseProductQuantity(product.id, product.stock)
                          }
                          aria-label={`Increase quantity of ${product.title}`}
                          className="min-w-9 h-9 text-gray-700 dark:text-zinc-200 hover:bg-gray-200 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right min-w-24">
                        <p className="font-bold text-lg text-gray-900 dark:text-zinc-50">
                          {CURRENCY_SYMBOL}
                          {discountCalculation(
                            product.price,
                            product.discountPercentage,
                          ).toFixed(2)}
                        </p>
                        {product.discountPercentage > 0 && (
                          <p className="text-xs text-gray-400 dark:text-zinc-500 line-through">
                            {CURRENCY_SYMBOL}
                            {product.price.toFixed(2)}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeProductToCart(product.id)}
                      aria-label={`Remove ${product.title} from cart`}
                      className="hidden sm:block p-2 rounded-lg text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="p-4 border-t border-gray-100 dark:border-zinc-800 text-right">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <button
                      type="button"
                      className="text-sm font-medium text-gray-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      Clear Cart
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Are you absolutely sure?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently
                        remove all items from your shopping cart.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => clearCart()}>
                        Yes, Clear Cart
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </div>

          <div className="lg:w-1/3">
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 shadow-sm p-6 sticky top-24">
              <h2 className="text-xl font-bold text-gray-900 dark:text-zinc-50 mb-4 pb-4 border-b border-gray-200 dark:border-zinc-800">
                {t("cart.orderSummary")}
              </h2>
              <div className="space-y-3">
                {totalDiscount > 0 && (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-zinc-400">
                        {t("cart.subtotal")}
                      </span>
                      <span className="font-medium text-gray-900 dark:text-zinc-100">
                        {CURRENCY_SYMBOL}
                        {subTotal.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-zinc-400">
                        {t("cart.discount")}
                      </span>
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">
                        -{CURRENCY_SYMBOL}
                        {totalDiscount.toFixed(2)}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex justify-between pt-4 border-t border-gray-200 dark:border-zinc-800 mt-4">
                  <span className="text-lg font-bold text-gray-900 dark:text-zinc-50">
                    {t("cart.total")}
                  </span>
                  <span className="text-lg font-bold text-gray-900 dark:text-zinc-50">
                    {CURRENCY_SYMBOL}
                    {totalPayable.toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="mt-6">
                <BuyAllButton />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
