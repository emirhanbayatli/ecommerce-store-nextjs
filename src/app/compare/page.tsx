"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { GitCompareArrows, ShoppingCart, Star, Trash2 } from "lucide-react";
import { AvailabilityStatus, Product } from "@/types/types";
import { CURRENCY_SYMBOL, discountCalculation } from "@/utils/uiUtils";
import { logger } from "@/utils/logger";
import { getProductsByIdsAction } from "@/app/actions/admin/products";
import { useCompareContext } from "../CompareContextProvider";
import { useCartDispatchContext } from "../CartContextProvider";
import { useLocaleContext } from "../LocaleContextProvider";
import { LoadingSpinner } from "../components/LoadingSpinner";

export default function ComparePage() {
  const { compareIds, toggleCompare, clearCompare } = useCompareContext();
  const cartDispatch = useCartDispatchContext();
  const { t } = useLocaleContext();

  const idsKey = useMemo(() => compareIds.join(","), [compareIds]);
  const [loadedState, setLoadedState] = useState<{
    key: string;
    products: Product[];
  }>({ key: "", products: [] });

  useEffect(() => {
    if (!idsKey) {
      return;
    }

    let cancelled = false;
    async function loadCompared() {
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
        logger.error("ComparePage", "Failed loading compared products", error);
        if (!cancelled) {
          setLoadedState({ key: idsKey, products: [] });
        }
      }
    }
    loadCompared();
    return () => {
      cancelled = true;
    };
  }, [idsKey]);

  const loading = Boolean(idsKey) && loadedState.key !== idsKey;
  const products = loadedState.key === idsKey ? loadedState.products : [];

  if (compareIds.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950/50">
          <GitCompareArrows
            size={30}
            className="text-indigo-600 dark:text-indigo-400"
            aria-hidden="true"
          />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-50 mb-2">
          {t("compare.empty")}
        </h1>
        <p className="text-sm text-gray-500 dark:text-zinc-400 mb-6">
          {t("compare.emptyHint")}
        </p>
        <Link
          href="/products"
          className="inline-flex items-center rounded-xl bg-indigo-600 hover:bg-indigo-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors"
        >
          {t("cart.browseProducts")}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-screen">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-50">
            {t("compare.title")}
          </h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
            {t("compare.subtitle")}
          </p>
        </div>
        <button
          type="button"
          onClick={clearCompare}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-gray-300 dark:border-zinc-700 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer"
        >
          <Trash2 size={15} aria-hidden="true" />
          {t("compare.clear")}
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-zinc-800">
                <th className="w-44 p-4 text-left font-semibold text-gray-500 dark:text-zinc-400">
                  Product
                </th>
                {products.map((product) => (
                  <th key={product.id} className="p-4 text-left align-top">
                    <div className="space-y-3">
                      <Link
                        href={`/products/${product.id}`}
                        className="relative block h-36 w-full rounded-xl bg-gray-50 dark:bg-zinc-800/60 overflow-hidden"
                      >
                        <Image
                          src={product.images[0] ?? "/error-image.png"}
                          alt={product.title}
                          fill
                          sizes="220px"
                          className="object-contain p-3"
                        />
                      </Link>
                      <Link
                        href={`/products/${product.id}`}
                        className="block font-bold text-gray-900 dark:text-zinc-100 hover:text-indigo-600 dark:hover:text-indigo-400 line-clamp-2"
                      >
                        {product.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleCompare(product.id)}
                        className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
              <CompareRow label="Price">
                {products.map((p) => {
                  const hasDiscount = p.discountPercentage > 0;
                  const finalPrice = hasDiscount
                    ? discountCalculation(p.price, p.discountPercentage)
                    : p.price;
                  return (
                    <td key={p.id} className="p-4">
                      <span className="font-bold text-lg text-gray-900 dark:text-zinc-50">
                        {CURRENCY_SYMBOL}
                        {finalPrice}
                      </span>
                      {hasDiscount && (
                        <span className="ml-2 text-xs text-gray-400 line-through">
                          {CURRENCY_SYMBOL}
                          {p.price}
                        </span>
                      )}
                    </td>
                  );
                })}
              </CompareRow>
              <CompareRow label="Rating">
                {products.map((p) => (
                  <td key={p.id} className="p-4">
                    {p.rating ? (
                      <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                        <Star size={13} className="fill-amber-400 text-amber-400" />
                        {p.rating.toFixed(1)}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                ))}
              </CompareRow>
              <CompareRow label="Availability">
                {products.map((p) => {
                  const out =
                    p.stock <= 0 ||
                    p.availabilityStatus === AvailabilityStatus.OUT_OF_STOCK;
                  return (
                    <td key={p.id} className="p-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          out
                            ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        }`}
                      >
                        {out ? t("product.outOfStock") : `${p.stock} in stock`}
                      </span>
                    </td>
                  );
                })}
              </CompareRow>
              <CompareRow label="Brand">
                {products.map((p) => (
                  <td key={p.id} className="p-4 text-gray-700 dark:text-zinc-300">
                    {p.brand || "—"}
                  </td>
                ))}
              </CompareRow>
              <CompareRow label="Category">
                {products.map((p) => (
                  <td key={p.id} className="p-4 text-gray-700 dark:text-zinc-300">
                    {p.category}
                  </td>
                ))}
              </CompareRow>
              <CompareRow label="Warranty">
                {products.map((p) => (
                  <td key={p.id} className="p-4 text-gray-700 dark:text-zinc-300">
                    {p.warrantyInformation || "—"}
                  </td>
                ))}
              </CompareRow>
              <CompareRow label="Return Policy">
                {products.map((p) => (
                  <td key={p.id} className="p-4 text-gray-700 dark:text-zinc-300">
                    {p.returnPolicy || "—"}
                  </td>
                ))}
              </CompareRow>
              <CompareRow label="Dimensions">
                {products.map((p) => (
                  <td key={p.id} className="p-4 text-gray-700 dark:text-zinc-300">
                    {p.dimensions
                      ? `${p.dimensions.width} × ${p.dimensions.height} × ${p.dimensions.depth} cm`
                      : "—"}
                  </td>
                ))}
              </CompareRow>
              <CompareRow label="Weight">
                {products.map((p) => (
                  <td key={p.id} className="p-4 text-gray-700 dark:text-zinc-300">
                    {p.weight ? `${p.weight} kg` : "—"}
                  </td>
                ))}
              </CompareRow>
              <CompareRow label="Action">
                {products.map((p) => {
                  const out =
                    p.stock <= 0 ||
                    p.availabilityStatus === AvailabilityStatus.OUT_OF_STOCK;
                  return (
                    <td key={p.id} className="p-4">
                      <button
                        type="button"
                        disabled={out}
                        onClick={() =>
                          cartDispatch?.addProductToCart(p.id, p.stripePriceId, {
                            minOrderQuantity: p.minimumOrderQuantity,
                            maxStock: p.stock,
                          })
                        }
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 hover:bg-indigo-600 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-indigo-500 dark:hover:text-white disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-xs font-semibold py-2.5 px-3 transition-colors cursor-pointer"
                      >
                        <ShoppingCart size={14} aria-hidden="true" />
                        {out ? t("product.outOfStock") : t("product.addToCart")}
                      </button>
                    </td>
                  );
                })}
              </CompareRow>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CompareRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <tr>
      <th className="p-4 text-left font-semibold text-gray-600 dark:text-zinc-400 bg-gray-50/60 dark:bg-zinc-950/40">
        {label}
      </th>
      {children}
    </tr>
  );
}
