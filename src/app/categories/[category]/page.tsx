import type { Metadata } from "next";
import Link from "next/link";
import { getCachedProducts } from "@/lib/server/productsData";
import ProductCard from "@/app/components/ProductCard";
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
  const products = await getCachedProducts();

  const matchingProducts = products.filter((product: Product) =>
    matchesCategorySlug(category, product.category),
  );

  if (matchingProducts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">
          No products found in {label}
        </h1>
        <p className="text-gray-500 mb-6">
          Check back soon or browse our full catalog.
        </p>
        <Link
          href="/products"
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
        >
          Browse All Products
        </Link>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 min-h-screen">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-6">
        {label}
      </h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
        {matchingProducts.map((product: Product) => (
          <Link key={product.id} href={`/products/${product.id}`}>
            <ProductCard
              title={product.title}
              imageUrl={product.images[0] ?? "/error-image.png"}
              altText={product.title}
              price={`${product.price}`}
              discount={product.discountPercentage}
              description={product.description}
            />
          </Link>
        ))}
      </div>
    </div>
  );
}
