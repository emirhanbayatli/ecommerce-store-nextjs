"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { AvailabilityStatus, Product, allCategories } from "@/types/types";
import { discountCalculation } from "@/utils/uiUtils";
import { useLocaleContext } from "../LocaleContextProvider";
import ProductCard from "./ProductCard";

interface ProductCatalogProps {
  products: Product[];
  title: string;
  subtitle?: string;
  hideCategoryFilter?: boolean;
}

type SortOption =
  | "featured"
  | "price-asc"
  | "price-desc"
  | "discount-desc"
  | "rating-desc";

function getEffectivePrice(product: Product): number {
  return product.discountPercentage > 0
    ? Number(discountCalculation(product.price, product.discountPercentage))
    : product.price;
}

export function ProductCatalog({
  products,
  title,
  subtitle,
  hideCategoryFilter = false,
}: ProductCatalogProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { t } = useLocaleContext();

  const q = searchParams.get("q") ?? "";
  const selectedCategory = searchParams.get("category") ?? "";
  const selectedBrand = searchParams.get("brand") ?? "";
  const minPrice = searchParams.get("minPrice") ?? "";
  const maxPrice = searchParams.get("maxPrice") ?? "";
  const inStockOnly = searchParams.get("inStock") === "1";
  const discountedOnly = searchParams.get("discounted") === "1";
  const sort = (searchParams.get("sort") as SortOption) || "featured";

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    const queryString = next.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
  }

  function resetFilters() {
    router.replace(pathname, { scroll: false });
  }

  const brands = useMemo(
    () =>
      Array.from(
        new Set(
          products
            .map((p) => p.brand?.trim())
            .filter((b): b is string => Boolean(b)),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [products],
  );

  const filteredProducts = useMemo(() => {
    const lowerQ = q.trim().toLowerCase();
    const minVal = minPrice !== "" ? Number(minPrice) : null;
    const maxVal = maxPrice !== "" ? Number(maxPrice) : null;

    const list = products.filter((product) => {
      if (lowerQ) {
        const hay = `${product.title} ${product.description} ${product.brand} ${product.category}`.toLowerCase();
        if (!hay.includes(lowerQ)) {
          return false;
        }
      }
      if (
        !hideCategoryFilter &&
        selectedCategory &&
        product.category !== selectedCategory
      ) {
        return false;
      }
      if (selectedBrand && product.brand !== selectedBrand) {
        return false;
      }
      const effPrice = getEffectivePrice(product);
      if (minVal !== null && Number.isFinite(minVal) && effPrice < minVal) {
        return false;
      }
      if (maxVal !== null && Number.isFinite(maxVal) && effPrice > maxVal) {
        return false;
      }
      if (
        inStockOnly &&
        (product.stock <= 0 ||
          product.availabilityStatus === AvailabilityStatus.OUT_OF_STOCK)
      ) {
        return false;
      }
      if (discountedOnly && !(product.discountPercentage > 0)) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (sort) {
      case "price-asc":
        sorted.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
        break;
      case "price-desc":
        sorted.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
        break;
      case "discount-desc":
        sorted.sort(
          (a, b) =>
            (b.discountPercentage ?? 0) - (a.discountPercentage ?? 0),
        );
        break;
      case "rating-desc":
        sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
        break;
      default:
        break;
    }

    return sorted;
  }, [
    products,
    q,
    selectedCategory,
    selectedBrand,
    minPrice,
    maxPrice,
    inStockOnly,
    discountedOnly,
    sort,
    hideCategoryFilter,
  ]);

  const hasActiveFilters = Boolean(
    q ||
      selectedCategory ||
      selectedBrand ||
      minPrice ||
      maxPrice ||
      inStockOnly ||
      discountedOnly ||
      sort !== "featured",
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-screen">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-50 tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
              {subtitle}
            </p>
          )}
        </div>
        <p className="text-sm font-medium text-gray-600 dark:text-zinc-400">
          {t("catalog.showing")}{" "}
          <span className="font-semibold text-gray-900 dark:text-zinc-100">
            {filteredProducts.length}
          </span>{" "}
          {t("catalog.of")} {products.length}
        </p>
      </div>

      <div className="mb-8 rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-zinc-100">
            <SlidersHorizontal
              size={16}
              className="text-indigo-600 dark:text-indigo-400"
              aria-hidden="true"
            />
            {t("catalog.filterSort")}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              <RotateCcw size={13} aria-hidden="true" />
              {t("catalog.resetFilters")}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => updateParam("q", e.target.value)}
              placeholder={t("catalog.searchPlaceholder")}
              aria-label="Search catalog"
              className="w-full rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 pl-9 pr-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {!hideCategoryFilter && (
            <select
              value={selectedCategory}
              onChange={(e) => updateParam("category", e.target.value)}
              aria-label="Filter by category"
              className="rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">{t("catalog.allCategories")}</option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}

          <select
            value={selectedBrand}
            onChange={(e) => updateParam("brand", e.target.value)}
            aria-label="Filter by brand"
            className="rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">{t("catalog.allBrands")}</option>
            {brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => updateParam("minPrice", e.target.value)}
              placeholder="Min $"
              aria-label="Minimum price"
              className="w-full rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => updateParam("maxPrice", e.target.value)}
              placeholder="Max $"
              aria-label="Maximum price"
              className="w-full rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => updateParam("sort", e.target.value)}
            aria-label="Sort products"
            className="rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="featured">{t("catalog.sortFeatured")}</option>
            <option value="price-asc">{t("catalog.sortPriceAsc")}</option>
            <option value="price-desc">{t("catalog.sortPriceDesc")}</option>
            <option value="discount-desc">{t("catalog.sortDiscountDesc")}</option>
            <option value="rating-desc">{t("catalog.sortRatingDesc")}</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-5 pt-1 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer text-gray-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) =>
                updateParam("inStock", e.target.checked ? "1" : "")
              }
              className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            {t("catalog.inStockOnly")}
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer text-gray-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={discountedOnly}
              onChange={(e) =>
                updateParam("discounted", e.target.checked ? "1" : "")
              }
              className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            {t("catalog.onSaleOnly")}
          </label>
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 py-16 px-6 text-center">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-zinc-100 mb-1">
            {t("catalog.noMatches")}
          </h2>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mb-5">
            {t("catalog.noMatchesHint")}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 transition-colors cursor-pointer"
          >
            {t("catalog.resetFilters")}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
          {filteredProducts.map((product) => (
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
