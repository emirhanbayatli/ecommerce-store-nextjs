"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, GitCompareArrows, Heart, ShoppingCart, Star } from "lucide-react";
import { AvailabilityStatus } from "@/types/types";
import { CURRENCY_SYMBOL, discountCalculation } from "@/utils/uiUtils";
import { useCartDispatchContext } from "../CartContextProvider";
import { useWishlistContext } from "../WishlistContextProvider";
import { useCompareContext } from "../CompareContextProvider";
import { useLocaleContext } from "../LocaleContextProvider";
import { QuickViewModal } from "./QuickViewModal";

interface ProductCardProps {
  id?: string;
  imageUrl: string;
  altText: string;
  title: string;
  description: string;
  price: string;
  discount?: number;
  stock?: number;
  rating?: number;
  category?: string;
  stripePriceId?: string;
  availabilityStatus?: AvailabilityStatus | string;
  minimumOrderQuantity?: number;
}

export default function ProductCard({
  id,
  imageUrl,
  altText,
  title,
  description,
  price,
  discount,
  stock,
  rating,
  category,
  stripePriceId,
  availabilityStatus,
  minimumOrderQuantity = 1,
}: ProductCardProps) {
  const cartDispatch = useCartDispatchContext();
  const { isWishlisted, toggleWishlist } = useWishlistContext();
  const { isCompared, toggleCompare } = useCompareContext();
  const { t } = useLocaleContext();
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  const numericPrice = Number(price);
  const hasDiscount = typeof discount === "number" && discount > 0;
  const discountedPrice = hasDiscount
    ? discountCalculation(numericPrice, discount)
    : numericPrice;
  const isOutOfStock =
    (typeof stock === "number" && stock <= 0) ||
    availabilityStatus === AvailabilityStatus.OUT_OF_STOCK;
  const isLowStock =
    !isOutOfStock && typeof stock === "number" && stock > 0 && stock <= 5;
  const wishlisted = id ? isWishlisted(id) : false;
  const compared = id ? isCompared(id) : false;

  const imageAndBadges = (
    <div className="relative w-full h-56 bg-gray-50 dark:bg-zinc-800/60 overflow-hidden">
      <Image
        alt={altText}
        fill
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
        className="object-contain p-4 transition-transform duration-300 group-hover:scale-105"
        src={imageUrl || "/error-image.png"}
      />
      <div className="absolute top-3 left-3 flex flex-col gap-1.5">
        {hasDiscount && (
          <span className="inline-flex items-center rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm">
            -{Math.round(discount)}%
          </span>
        )}
        {isOutOfStock && (
          <span className="inline-flex items-center rounded-full bg-zinc-900/85 px-2.5 py-0.5 text-xs font-semibold text-white">
            {t("product.outOfStock")}
          </span>
        )}
        {isLowStock && (
          <span className="inline-flex items-center rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm">
            {stock} {t("product.lowStock")}
          </span>
        )}
      </div>
    </div>
  );

  const infoSection = (
    <div className="px-5 pt-4 pb-2 flex-1 flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-1.5 min-h-5">
        {category ? (
          <span className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400 truncate">
            {category}
          </span>
        ) : (
          <span />
        )}
        {typeof rating === "number" && rating > 0 && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400 shrink-0">
            <Star size={12} className="fill-amber-400 text-amber-400" />
            {rating.toFixed(1)}
          </span>
        )}
      </div>
      <h3 className="text-base font-semibold text-gray-900 dark:text-zinc-100 mb-1.5 line-clamp-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
        {title}
      </h3>
      <p className="text-gray-600 dark:text-zinc-400 text-sm mb-3 line-clamp-2 leading-relaxed">
        {description}
      </p>
      <div className="mt-auto flex items-baseline gap-2.5">
        <p className="text-gray-900 dark:text-zinc-50 font-bold text-2xl tracking-tight">
          {CURRENCY_SYMBOL}
          {discountedPrice}
        </p>
        {hasDiscount && (
          <p className="text-gray-400 dark:text-zinc-500 font-normal text-sm line-through">
            {CURRENCY_SYMBOL}
            {price}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <>
      <article className="group relative flex flex-col h-full bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200/80 dark:border-zinc-800 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden">
        {id && (
          <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => toggleWishlist(id)}
              aria-label={
                wishlisted
                  ? `Remove ${title} from wishlist`
                  : `Add ${title} to wishlist`
              }
              aria-pressed={wishlisted}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/90 dark:bg-zinc-900/90 backdrop-blur border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 hover:text-rose-500 dark:hover:text-rose-400 shadow-sm transition-colors cursor-pointer"
            >
              <Heart
                size={15}
                className={wishlisted ? "fill-rose-500 text-rose-500" : ""}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={() => setQuickViewOpen(true)}
              aria-label={`${t("product.quickView")}: ${title}`}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/90 dark:bg-zinc-900/90 backdrop-blur border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 hover:text-indigo-600 dark:hover:text-indigo-400 shadow-sm transition-colors cursor-pointer opacity-100 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100"
            >
              <Eye size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => toggleCompare(id)}
              aria-label={
                compared
                  ? `${t("product.compared")}: ${title}`
                  : `${t("product.compare")}: ${title}`
              }
              aria-pressed={compared}
              className={`inline-flex items-center justify-center w-8 h-8 rounded-full backdrop-blur border shadow-sm transition-colors cursor-pointer ${
                compared
                  ? "bg-indigo-600 border-indigo-600 text-white"
                  : "bg-white/90 dark:bg-zinc-900/90 border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 hover:text-indigo-600 dark:hover:text-indigo-400 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100"
              }`}
            >
              <GitCompareArrows size={14} aria-hidden="true" />
            </button>
          </div>
        )}

        {id ? (
          <Link
            href={`/products/${id}`}
            className="flex flex-col flex-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-t-2xl"
          >
            {imageAndBadges}
            {infoSection}
          </Link>
        ) : (
          <div className="flex flex-col flex-1">
            {imageAndBadges}
            {infoSection}
          </div>
        )}

        {id && cartDispatch && (
          <div className="px-5 pb-4 pt-3">
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() =>
                cartDispatch.addProductToCart(id, stripePriceId, {
                  minOrderQuantity: minimumOrderQuantity,
                  maxStock: stock,
                })
              }
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 hover:bg-indigo-600 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-indigo-500 dark:hover:text-white disabled:bg-gray-300 dark:disabled:bg-zinc-800 disabled:text-gray-500 disabled:cursor-not-allowed text-white text-sm font-semibold py-2.5 px-4 transition-colors cursor-pointer"
            >
              <ShoppingCart size={16} aria-hidden="true" />
              {isOutOfStock ? t("product.outOfStock") : t("product.addToCart")}
            </button>
          </div>
        )}
      </article>

      {id && quickViewOpen && (
        <QuickViewModal
          product={{
            id,
            title,
            description,
            images: [imageUrl || "/error-image.png"],
            price: numericPrice,
            discount,
            stock,
            rating,
            category,
            stripePriceId,
            availabilityStatus,
            minimumOrderQuantity,
          }}
          onClose={() => setQuickViewOpen(false)}
        />
      )}
    </>
  );
}
