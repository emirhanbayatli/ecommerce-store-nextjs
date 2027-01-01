"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingCart, Star, X } from "lucide-react";
import { AvailabilityStatus } from "@/types/types";
import { CURRENCY_SYMBOL, discountCalculation } from "@/utils/uiUtils";
import { useCartDispatchContext } from "../CartContextProvider";
import { useWishlistContext } from "../WishlistContextProvider";
import { useLocaleContext } from "../LocaleContextProvider";

export interface QuickViewProduct {
  id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  discount?: number;
  stock?: number;
  rating?: number;
  category?: string;
  stripePriceId?: string;
  availabilityStatus?: AvailabilityStatus | string;
  minimumOrderQuantity?: number;
}

export function QuickViewModal({
  product,
  onClose,
}: {
  product: QuickViewProduct | null;
  onClose: () => void;
}) {
  const { t } = useLocaleContext();
  const cartDispatch = useCartDispatchContext();
  const { isWishlisted, toggleWishlist } = useWishlistContext();
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (!product) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [product, onClose]);

  if (!product || typeof document === "undefined") {
    return null;
  }

  const gallery =
    product.images.length > 0 ? product.images : ["/error-image.png"];
  const activeImage = gallery[Math.min(selectedIndex, gallery.length - 1)];
  const hasDiscount = typeof product.discount === "number" && product.discount > 0;
  const finalPrice = hasDiscount
    ? discountCalculation(product.price, product.discount!)
    : product.price;
  const isOutOfStock =
    (typeof product.stock === "number" && product.stock <= 0) ||
    product.availabilityStatus === AvailabilityStatus.OUT_OF_STOCK;
  const wishlisted = isWishlisted(product.id);

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.title}
        className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl grid grid-cols-1 md:grid-cols-2 animate-modal-in"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t("quickView.close")}
          className="absolute top-3 right-3 z-20 rounded-full bg-white/90 dark:bg-zinc-800/90 p-2 text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white shadow-sm cursor-pointer"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <div className="bg-gray-50 dark:bg-zinc-800/60 p-6 flex flex-col gap-3">
          <div className="relative h-64 w-full">
            <Image
              src={activeImage}
              alt={product.title}
              fill
              sizes="(max-width: 768px) 100vw, 400px"
              className="object-contain"
            />
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-2 overflow-x-auto justify-center">
              {gallery.slice(0, 5).map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer ${
                    idx === selectedIndex
                      ? "border-indigo-600"
                      : "border-gray-200 dark:border-zinc-700"
                  }`}
                >
                  <Image
                    src={img}
                    alt={`${product.title} ${idx + 1}`}
                    fill
                    sizes="48px"
                    className="object-contain p-1"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              {product.category && (
                <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
                  {product.category}
                </span>
              )}
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  isOutOfStock
                    ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                    : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                }`}
              >
                {isOutOfStock ? t("product.outOfStock") : t("product.inStock")}
              </span>
            </div>

            <h2 className="text-xl font-bold text-gray-900 dark:text-zinc-50 leading-snug">
              {product.title}
            </h2>

            {typeof product.rating === "number" && product.rating > 0 && (
              <div className="inline-flex items-center gap-1 text-sm font-medium text-amber-600 dark:text-amber-400">
                <Star size={14} className="fill-amber-400 text-amber-400" />
                {product.rating.toFixed(1)}
              </div>
            )}

            <p className="text-sm text-gray-600 dark:text-zinc-400 line-clamp-4 leading-relaxed">
              {product.description}
            </p>

            <div className="flex items-baseline gap-2.5 pt-2">
              <span className="text-2xl font-bold text-gray-900 dark:text-zinc-50">
                {CURRENCY_SYMBOL}
                {finalPrice}
              </span>
              {hasDiscount && (
                <span className="text-sm text-gray-400 line-through">
                  {CURRENCY_SYMBOL}
                  {product.price}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => {
                  cartDispatch?.addProductToCart(
                    product.id,
                    product.stripePriceId,
                    {
                      minOrderQuantity: product.minimumOrderQuantity ?? 1,
                      maxStock: product.stock,
                    },
                  );
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white text-sm font-semibold py-2.5 px-4 transition-colors cursor-pointer"
              >
                <ShoppingCart size={16} aria-hidden="true" />
                {isOutOfStock ? t("product.outOfStock") : t("product.addToCart")}
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={product.title}
                aria-pressed={wishlisted}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gray-300 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 hover:text-rose-500 cursor-pointer"
              >
                <Heart
                  size={18}
                  className={wishlisted ? "fill-rose-500 text-rose-500" : ""}
                  aria-hidden="true"
                />
              </button>
            </div>
            <Link
              href={`/products/${product.id}`}
              onClick={onClose}
              className="block w-full rounded-xl border border-gray-300 dark:border-zinc-700 py-2 text-center text-sm font-semibold text-gray-700 dark:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {t("product.viewDetails")}
            </Link>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
