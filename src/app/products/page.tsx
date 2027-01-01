import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getCachedProducts } from "@/lib/server/productsData";
import { getServerLocale } from "@/i18n/server";
import { translate } from "@/i18n";
import { ProductCatalog } from "../components/ProductCatalog";
import { LoadingSpinner } from "../components/LoadingSpinner";

export const metadata: Metadata = {
  title: "All Products",
  description:
    "Browse our full catalog of electronics, laptops, smartphones, and smart devices.",
  alternates: {
    canonical: "/products",
  },
};

export default async function Products() {
  const [products, locale] = await Promise.all([
    getCachedProducts(),
    getServerLocale(),
  ]);
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-zinc-100 mb-2">
          No products available yet
        </h1>
        <p className="text-gray-500 dark:text-zinc-400 mb-6">
          Check back soon for new arrivals.
        </p>
        <Link
          href="/"
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition-colors"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          <LoadingSpinner />
        </div>
      }
    >
      <ProductCatalog
        products={products}
        title={t("catalog.allProducts")}
        subtitle={t("catalog.allProductsSubtitle")}
      />
    </Suspense>
  );
}
