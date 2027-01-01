import { getProductsAction } from "@/app/actions/admin/products";
import ProductCard from "@/app/components/ProductCard";
import { Product } from "@/types/types";
import { matchesCategorySlug } from "@/utils/uiUtils";
import Link from "next/link";

export default async function Categories({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const products = await getProductsAction();

  const matchingProducts = products.filter((product: Product) =>
    matchesCategorySlug(category, product.category),
  );

  if (matchingProducts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">
          No products found in this category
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
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6 p-4 sm:p-6 min-h-screen">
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
  );
}
