import Link from "next/link";
import { Product } from "../../types/types";
import { getProductsAction } from "../actions/admin/products";
import ProductCard from "../components/ProductCard";

export const dynamic = "force-dynamic";

export default async function Products() {
  let products: Product[] | null = null;
  try {
    products = await getProductsAction();
  } catch (error) {
    console.error("Failed loading products:", error);
  }

  if (!products) {
    return (
      <div>
        <h1 className="text-3xl text-gray-600 text-center min-h-screen flex items-center justify-center">
          Something went wrong!
        </h1>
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
