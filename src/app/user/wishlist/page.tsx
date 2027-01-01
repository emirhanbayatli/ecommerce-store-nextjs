"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Product } from "@/types/types";
import { logger } from "@/utils/logger";
import { getProductsByIdsAction } from "@/app/actions/admin/products";
import { useWishlistContext } from "@/app/WishlistContextProvider";
import { useLocaleContext } from "@/app/LocaleContextProvider";
import ProductCard from "@/app/components/ProductCard";
import { LoadingSpinner } from "@/app/components/LoadingSpinner";

export default function WishlistPage() {
  const { wishlist } = useWishlistContext();
  const { t } = useLocaleContext();
  const [loadedState, setLoadedState] = useState<{
    key: string;
    products: Product[];
  }>({ key: "", products: [] });

  const idsKey = useMemo(
    () => Array.from(new Set(wishlist)).sort().join(","),
    [wishlist],
  );

  useEffect(() => {
    if (!idsKey) {
      return;
    }

    let cancelled = false;
    const ids = idsKey.split(",");

    async function loadWishlistProducts() {
      try {
        const fetched = await getProductsByIdsAction(ids);
        if (!cancelled) {
          setLoadedState({ key: idsKey, products: fetched });
        }
      } catch (error) {
        logger.error("WishlistPage", "Failed to load wishlist products", error);
        if (!cancelled) {
          setLoadedState({ key: idsKey, products: [] });
        }
      }
    }

    loadWishlistProducts();
    return () => {
      cancelled = true;
    };
  }, [idsKey]);

  const loading = Boolean(idsKey) && loadedState.key !== idsKey;
  const products = loadedState.key === idsKey ? loadedState.products : [];

  if (wishlist.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 dark:bg-rose-950/40">
          <Heart
            size={30}
            className="text-rose-500 dark:text-rose-400"
            aria-hidden="true"
          />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-50 mb-2">
          {t("wishlist.empty")}
        </h1>
        <p className="text-sm text-gray-500 dark:text-zinc-400 mb-6">
          {t("wishlist.emptyHint")}
        </p>
        <Link
          href="/products"
          className="inline-flex items-center rounded-xl bg-indigo-600 hover:bg-indigo-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors"
        >
          {t("wishlist.explore")}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-screen">
      <div className="flex items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-50 tracking-tight">
            {t("wishlist.title")}
          </h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
            {wishlist.length} saved {wishlist.length === 1 ? "item" : "items"}
          </p>
        </div>
        <Link
          href="/products"
          className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          {t("wishlist.continueShopping")}
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              id={product.id}
              title={product.title}
              imageUrl={product.images[0] ?? "/error-image.png"}
              altText={product.title}
              price={`${product.price}`}
              description={product.description}
              discount={product.discountPercentage}
              stock={product.stock}
              rating={product.rating}
              category={product.category}
              stripePriceId={product.stripePriceId}
              availabilityStatus={product.availabilityStatus}
              minimumOrderQuantity={product.minimumOrderQuantity}
            />
          ))}
        </div>
      )}
    </div>
  );
}
