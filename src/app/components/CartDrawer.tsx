"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Truck, X } from "lucide-react";
import { Product } from "@/types/types";
import { CURRENCY_SYMBOL, discountCalculation } from "@/utils/uiUtils";
import { logger } from "@/utils/logger";
import { getProductsByIdsAction } from "@/app/actions/admin/products";
import { useCartContext, useCartDispatchContext } from "../CartContextProvider";
import { useLocaleContext } from "../LocaleContextProvider";
import { BuyAllButton } from "./BuyAllButton";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function CartDrawer({ open, onClose }: CartDrawerProps) {
  const cart = useCartContext();
  const cartDispatch = useCartDispatchContext();
  const { t } = useLocaleContext();
  const [loadedState, setLoadedState] = useState<{
    key: string;
    products: Product[];
  }>({ key: "", products: [] });

  const idsKey = useMemo(
    () =>
      Array.from(new Set(cart.map((item) => item.id)))
        .sort()
        .join(","),
    [cart],
  );

  useEffect(() => {
    if (!open || !idsKey) {
      return;
    }

    let cancelled = false;
    const ids = idsKey.split(",");

    async function loadProducts() {
      try {
        const fetched = await getProductsByIdsAction(ids);
        if (!cancelled) {
          setLoadedState({ key: idsKey, products: fetched });
        }
      } catch (error) {
        logger.error("CartDrawer", "Failed to load cart products", error);
        if (!cancelled) {
          setLoadedState({ key: idsKey, products: [] });
        }
      }
    }

    loadProducts();
    return () => {
      cancelled = true;
    };
  }, [open, idsKey]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") {
    return null;
  }

  const loading = Boolean(idsKey) && loadedState.key !== idsKey;
  const productMap = new Map(
    (loadedState.key === idsKey ? loadedState.products : []).map((p) => [
      p.id,
      p,
    ]),
  );

  const itemsWithDetails = cart
    .map((item) => {
      const product = productMap.get(item.id);
      if (!product) {
        return null;
      }
      const unitPrice =
        product.discountPercentage > 0
          ? Number(
              discountCalculation(product.price, product.discountPercentage),
            )
          : product.price;
      return {
        ...item,
        product,
        unitPrice,
        lineTotal: unitPrice * item.quantity,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const subtotal = itemsWithDetails.reduce(
    (sum, item) => sum + item.lineTotal,
    0,
  );
  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-white dark:bg-zinc-950 border-l border-gray-200 dark:border-zinc-800 shadow-2xl animate-drawer-in"
      >
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag
              size={20}
              className="text-indigo-600 dark:text-indigo-400"
              aria-hidden="true"
            />
            <h2 className="text-lg font-bold text-gray-900 dark:text-zinc-100">
              {t("cart.yourCart")} ({totalCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart drawer"
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="mb-4 rounded-full bg-gray-100 dark:bg-zinc-900 p-4">
                <ShoppingBag
                  size={32}
                  className="text-gray-400 dark:text-zinc-500"
                  aria-hidden="true"
                />
              </div>
              <p className="text-base font-semibold text-gray-900 dark:text-zinc-100">
                {t("cart.empty")}
              </p>
              <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
                {t("cart.emptyHint")}
              </p>
              <Link
                href="/products"
                onClick={onClose}
                className="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                {t("cart.browseProducts")}
              </Link>
            </div>
          ) : loading ? (
            <div className="space-y-4">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="h-20 rounded-xl bg-gray-100 dark:bg-zinc-900 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-gray-200 dark:divide-zinc-800">
              {itemsWithDetails.map((entry) => (
                <li key={entry.id} className="flex gap-4 py-4">
                  <Link
                    href={`/products/${entry.id}`}
                    onClick={onClose}
                    className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-900"
                  >
                    <Image
                      src={entry.product.images[0] ?? "/error-image.png"}
                      alt={entry.product.title}
                      fill
                      sizes="80px"
                      className="object-contain p-2"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col min-w-0">
                    <Link
                      href={`/products/${entry.id}`}
                      onClick={onClose}
                      className="text-sm font-semibold text-gray-900 dark:text-zinc-100 truncate hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      {entry.product.title}
                    </Link>
                    <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
                      {CURRENCY_SYMBOL}
                      {entry.unitPrice.toFixed(2)} each
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="inline-flex items-center rounded-lg border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-900">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${entry.product.title}`}
                          onClick={() =>
                            cartDispatch?.removeProductToCart(entry.id)
                          }
                          className="p-1.5 text-gray-600 hover:text-gray-900 dark:text-zinc-300 dark:hover:text-white cursor-pointer"
                        >
                          <Minus size={14} aria-hidden="true" />
                        </button>
                        <span className="px-2.5 text-sm font-semibold text-gray-900 dark:text-zinc-100">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${entry.product.title}`}
                          onClick={() =>
                            cartDispatch?.increaseProductQuantity(
                              entry.id,
                              entry.product.stock,
                            )
                          }
                          className="p-1.5 text-gray-600 hover:text-gray-900 dark:text-zinc-300 dark:hover:text-white cursor-pointer"
                        >
                          <Plus size={14} aria-hidden="true" />
                        </button>
                      </div>
                      <p className="text-sm font-bold text-gray-900 dark:text-zinc-100">
                        {CURRENCY_SYMBOL}
                        {entry.lineTotal.toFixed(2)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-gray-200 dark:border-zinc-800 px-5 py-4 space-y-3 bg-gray-50/80 dark:bg-zinc-900/60">
            <div className="flex items-center gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <Truck size={15} aria-hidden="true" />
              <span>{t("cart.freeShippingNote")}</span>
            </div>
            <div className="flex items-center justify-between text-base">
              <span className="font-medium text-gray-600 dark:text-zinc-400">
                {t("cart.subtotal")}
              </span>
              <span className="font-bold text-gray-900 dark:text-zinc-50 text-lg">
                {CURRENCY_SYMBOL}
                {subtotal.toFixed(2)}
              </span>
            </div>
            <BuyAllButton disabled={loading} />
            <Link
              href="/cart"
              onClick={onClose}
              className="block w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 py-2 text-center text-sm font-semibold text-gray-700 dark:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {t("cart.viewFullCart")}
            </Link>
          </div>
        )}
      </aside>
    </div>,
    document.body,
  );
}
