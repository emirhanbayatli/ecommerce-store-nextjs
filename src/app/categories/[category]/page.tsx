import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getCachedProducts } from "@/lib/server/productsData";
import { getServerLocale } from "@/i18n/server";
import { translate } from "@/i18n";
import { ProductCatalog } from "@/app/components/ProductCatalog";
import { LoadingSpinner } from "@/app/components/LoadingSpinner";
import { Product, allCategories } from "@/types/types";
import { matchesCategorySlug, toCategorySlug } from "@/utils/uiUtils";

function getCategoryLabel(slug: string): string {
  const matched = allCategories.find((cat) => matchesCategorySlug(slug, cat));
  if (matched) {
    return matched;
  }
  return slug
    .replace(/-/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const label = getCategoryLabel(category);
  return {
    title: label,
    description: `Browse ${label} products with fast shipping and secure Stripe checkout.`,
    alternates: {
      canonical: `/categories/${toCategorySlug(label)}`,
    },
    openGraph: {
      title: `${label} | E-Commerce Store`,
      description: `Shop the latest ${label} products.`,
    },
  };
}

export default async function Categories({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const label = getCategoryLabel(category);
  const [products, locale] = await Promise.all([
    getCachedProducts(),
    getServerLocale(),
  ]);
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);

  const matchingProducts = products.filter((product: Product) =>
    matchesCategorySlug(category, product.category),
  );

  if (matchingProducts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-zinc-100 mb-2">
          No products found in {label}
        </h1>
        <p className="text-gray-500 dark:text-zinc-400 mb-6">
          Check back soon or browse our full catalog.
        </p>
        <Link
          href="/products"
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition-colors"
        >
          Browse All Products
        </Link>
      </div>
    );
  }

  return (
    <div>
      <nav
        aria-label="Breadcrumb"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 text-sm text-gray-500 dark:text-zinc-400"
      >
        <ol className="flex items-center gap-2">
          <li>
            <Link
              href="/"
              className="hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              {t("common.home")}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href="/products"
              className="hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              {t("nav.products")}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-medium text-gray-900 dark:text-zinc-100">
            {label}
          </li>
        </ol>
      </nav>

      <Suspense
        fallback={
          <div className="flex items-center justify-center min-h-[60vh]">
            <LoadingSpinner />
          </div>
        }
      >
        <ProductCatalog
          products={matchingProducts}
          title={label}
          subtitle={`Browse all ${label.toLowerCase()} products`}
          hideCategoryFilter
        />
      </Suspense>
    </div>
  );
}
