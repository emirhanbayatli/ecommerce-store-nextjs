"use client";
import { Heart } from "lucide-react";
import { Button } from "../components/Button";
import { useCartDispatchContext } from "../CartContextProvider";
import { useWishlistContext } from "../WishlistContextProvider";
import { useLocaleContext } from "../LocaleContextProvider";
import { BackInStockForm } from "./BackInStockForm";
import Carousel from "./Carousel";
import { CURRENCY_SYMBOL, discountCalculation } from "@/utils/uiUtils";
import { AvailabilityStatus } from "@/types/types";

export interface ItemDescProps {
  id: string;
  title: string;
  imgSrc: string[];
  imgAlt: string;
  price: number;
  rating: string;
  description: string;
  stripePriceId?: string;
  discount?: number;
  stock?: number;
  availabilityStatus?: AvailabilityStatus | string;
  minimumOrderQuantity?: number;
}

export default function ItemDesc({
  id,
  title,
  imgSrc,
  stripePriceId,
  price,
  rating,
  description,
  discount,
  stock,
  availabilityStatus,
  minimumOrderQuantity = 1,
}: ItemDescProps) {
  const cartDispatch = useCartDispatchContext();
  const { isWishlisted, toggleWishlist } = useWishlistContext();
  const { t } = useLocaleContext();
  if (!cartDispatch) {
    throw new Error(
      "CartDispatchContext is undefined. Make sure your component is wrapped in the CartContextProvider.",
    );
  }

  const { addProductToCart } = cartDispatch;
  const wishlisted = isWishlisted(id);
  const hasDiscount = typeof discount === "number" && discount > 0;

  const isOutOfStock =
    (typeof stock === "number" && stock <= 0) ||
    availabilityStatus === AvailabilityStatus.OUT_OF_STOCK;
  const isLowStock =
    !isOutOfStock && typeof stock === "number" && stock > 0 && stock <= 5;

  return (
    <div className="flex items-center justify-center py-4">
      <div className="rounded-2xl border border-gray-200 dark:border-zinc-800 shadow-lg bg-white dark:bg-zinc-900 m-4 flex w-full max-w-6xl flex-col md:flex-row overflow-hidden">
        <div className="w-full md:w-1/2 bg-gray-50 dark:bg-zinc-800/50">
          <Carousel images={imgSrc} />
        </div>
        <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full ${
                isOutOfStock
                  ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
              }`}
            >
              {isOutOfStock ? t("product.outOfStock") : t("product.inStock")}
            </span>
            {isLowStock && (
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                {stock} {t("product.lowStock")}
              </span>
            )}
            {hasDiscount && (
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                {t("product.saveBadge")} {Math.round(discount)}%
              </span>
            )}
          </div>

          <h1 className="text-gray-900 dark:text-zinc-50 font-bold text-2xl sm:text-3xl leading-tight">
            {title}
          </h1>
          <div className="flex text-amber-500">
            <p className="text-lg">{rating}</p>
          </div>

          <p className="text-gray-600 dark:text-zinc-400 text-base leading-relaxed">
            {description}
          </p>
          {minimumOrderQuantity > 1 && (
            <p className="text-xs text-gray-500 dark:text-zinc-400">
              {t("product.minOrder")} {minimumOrderQuantity}
            </p>
          )}
          <div className="flex items-baseline gap-3 pt-4">
            {hasDiscount ? (
              <>
                <p className="text-gray-900 dark:text-zinc-50 font-bold text-3xl sm:text-4xl">
                  {CURRENCY_SYMBOL +
                    discountCalculation(Number(price), discount)}
                </p>
                <p className="text-gray-400 dark:text-zinc-500 font-light text-xl line-through">
                  {CURRENCY_SYMBOL + price}
                </p>
              </>
            ) : (
              <p className="text-gray-900 dark:text-zinc-50 font-bold text-3xl sm:text-4xl">
                {CURRENCY_SYMBOL + price}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 pt-4">
            <Button
              label={isOutOfStock ? t("product.outOfStock") : t("product.addToCart")}
              disabled={isOutOfStock}
              className="flex-1"
              onClick={() =>
                addProductToCart(id.toString(), stripePriceId, {
                  minOrderQuantity: minimumOrderQuantity,
                  maxStock: stock,
                })
              }
            />
            <button
              type="button"
              onClick={() => toggleWishlist(id)}
              aria-label={
                wishlisted
                  ? `Remove ${title} from wishlist`
                  : `Add ${title} to wishlist`
              }
              aria-pressed={wishlisted}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-gray-600 dark:text-zinc-300 hover:border-rose-400 hover:text-rose-500 transition-colors cursor-pointer"
            >
              <Heart
                size={20}
                className={wishlisted ? "fill-rose-500 text-rose-500" : ""}
                aria-hidden="true"
              />
            </button>
          </div>

          {isOutOfStock && <BackInStockForm productId={id} />}
        </div>
      </div>
    </div>
  );
}
