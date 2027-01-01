"use client";

import { useEffect, useMemo, useState } from "react";
import { Product } from "@/types/types";
import { getProductsByIdsAction } from "@/app/actions/admin/products";
import { useRecentlyViewed } from "@/lib/client/recentlyViewed";
import { logger } from "@/utils/logger";
import { useLocaleContext } from "../LocaleContextProvider";
import ProductCard from "./ProductCard";

export function RecentlyViewedSection({
  excludeId,
  maxItems = 4,
}: {
  excludeId?: string;
  maxItems?: number;
}) {
  const { t } = useLocaleContext();
  const rawIds = useRecentlyViewed();
  const targetIds = useMemo(
    () =>
      rawIds.filter((id) => id !== excludeId).slice(0, maxItems),
    [rawIds, excludeId, maxItems],
  );
  const idsKey = targetIds.join(",");

  const [loadedState, setLoadedState] = useState<{
    key: string;
    products: Product[];
  }>({ key: "", products: [] });

  useEffect(() => {
    if (!idsKey) {
      return;
    }

    let cancelled = false;
    async function loadRecent() {
      try {
        const fetched = await getProductsByIdsAction(idsKey.split(","));
        if (!cancelled) {
          const ordered = idsKey
            .split(",")
            .map((id) => fetched.find((p) => p.id === id))
            .filter((p): p is Product => Boolean(p));
          setLoadedState({ key: idsKey, products: ordered });
        }
      } catch (error) {
        logger.warn("RecentlyViewed", "Failed loading recent products", error);
        if (!cancelled) {
          setLoadedState({ key: idsKey, products: [] });
        }
      }
    }

    loadRecent();
    return () => {
      cancelled = true;
    };
  }, [idsKey]);

  const products = loadedState.key === idsKey ? loadedState.products : [];
  if (products.length === 0) {
    return null;
  }

  return (
    <section className="mt-16 mb-8">
      <div className="mb-6">
        <h2 className="font-bold text-2xl sm:text-3xl text-gray-900 dark:text-zinc-50 tracking-tight">
          {t("recentlyViewed.title")}
        </h2>
        <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
          {t("recentlyViewed.subtitle")}
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            id={product.id}
            imageUrl={product.images[0] ?? "/error-image.png"}
            altText={product.title}
            title={product.title}
            description={product.description}
            price={`${product.price}`}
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
    </section>
  );
}
