import Link from "next/link";
import type { Metadata } from "next";
import { Product } from "@/types/types";
import { getCachedProducts } from "@/lib/server/productsData";
import ProductCard from "../components/ProductCard";

export const metadata: Metadata = {
  title: "All Products",
  description:
    "Browse our full catalog of electronics, laptops, smartphones, and smart devices.",
  alternates: {
    canonical: "/products",
  },
};

export default async function Products() {
  const products = await getCachedProducts();

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">
          No products available yet
        </h1>
        <p className="text-gray-500 mb-6">
          Check back soon for new arrivals.
        </p>
        <Link
          href="/"
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6 p-4 sm:p-6 min-h-screen">
      {products.map((product: Product) => (
        <Link key={product.id} href={`/products/${product.id}`}>
          <ProductCard
            title={product.title}
            imageUrl={product.images[0] ?? "/error-image.png"}
            altText={product.title}
            price={`${product.price}`}
            description={product.description}
            discount={product.discountPercentage}
          />
        </Link>
      ))}
    </div>
  );
}
