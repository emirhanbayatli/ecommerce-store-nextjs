import Link from "next/link";
import type { Metadata } from "next";
import { getCachedProducts } from "@/lib/server/productsData";
import { getServerLocale } from "@/i18n/server";
import { translate } from "@/i18n";
import ProductCard from "./components/ProductCard";
import { CategoryCard } from "./components/CategoryCard";
import { HeroWithSearch } from "./components/HeroWithSearch";
import FeaturedArea from "./components/FeaturedArea";
import { RecentlyViewedSection } from "./components/RecentlyViewedSection";

export const metadata: Metadata = {
  title: "Home",
  description:
    "Explore featured tech products, laptops, smartphones, and accessories with secure checkout.",
};

export default async function Home() {
  const [products, locale] = await Promise.all([
    getCachedProducts(),
    getServerLocale(),
  ]);
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);

  const exploreProducts = products.filter((product) =>
    product.status?.includes("Explore"),
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10">
      <HeroWithSearch />

      <div className="mt-12 grid grid-cols-1 lg:grid-cols-4 gap-8">
        <section className="lg:col-span-3">
          <div className="flex items-end justify-between mb-6 gap-4">
            <div>
              <h2 className="font-bold text-2xl sm:text-3xl text-gray-900 dark:text-zinc-50 tracking-tight">
                {t("home.exploreTitle")}
              </h2>
              <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
                {t("home.exploreSubtitle")}
              </p>
            </div>
            <Link
              href="/products"
              className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
            >
              {t("home.viewAll")}
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {exploreProducts.slice(0, 9).map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                imageUrl={product.images[0] ?? "/error-image.png"}
                altText={product.title}
                title={product.title}
                description={product.description}
                discount={product.discountPercentage}
                price={`${product.price}`}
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

        <section className="lg:col-span-1">
          <div className="mb-6">
            <h2 className="font-bold text-2xl sm:text-3xl text-gray-900 dark:text-zinc-50 tracking-tight">
              {t("home.categoriesTitle")}
            </h2>
            <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
              {t("home.categoriesSubtitle")}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            <Link href="/categories/laptops">
              <CategoryCard
                title="High-Performance Computing"
                imageUrl="https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1200&q=80"
              />
            </Link>

            <Link href="/categories/smartphones">
              <CategoryCard
                title="Next-Gen Mobile Devices"
                imageUrl="https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80"
              />
            </Link>

            <Link href="/categories/computer-accessories">
              <CategoryCard
                title="Advanced Peripherals"
                imageUrl="https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=1200&q=80"
              />
            </Link>

            <Link href="/categories/smartwatches">
              <CategoryCard
                title="Connectivity & Smart Features"
                imageUrl="https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=1200&q=80"
              />
            </Link>
          </div>
        </section>
      </div>

      <section className="mt-16 mb-8">
        <div className="flex items-end justify-between mb-6 gap-4">
          <div>
            <h2 className="font-bold text-2xl sm:text-3xl text-gray-900 dark:text-zinc-50 tracking-tight">
              {t("home.featuredTitle")}
            </h2>
            <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
              {t("home.featuredSubtitle")}
            </p>
          </div>
        </div>
        <FeaturedArea products={products} />
      </section>

      <RecentlyViewedSection maxItems={4} />
    </div>
  );
}
