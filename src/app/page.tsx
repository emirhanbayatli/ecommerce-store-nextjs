import Link from "next/link";
import type { Metadata } from "next";
import { getCachedProducts } from "@/lib/server/productsData";
import ProductCard from "./components/ProductCard";
import { CategoryCard } from "./components/CategoryCard";
import { HeroWithSearch } from "./components/HeroWithSearch";
import FeaturedArea from "./components/FeaturedArea";

export const metadata: Metadata = {
  title: "Home",
  description:
    "Explore featured tech products, laptops, smartphones, and accessories with secure checkout.",
};

export default async function Home() {
  const products = await getCachedProducts();

  const exploreProducts = products.filter((product) =>
    product.status?.includes("Explore"),
  );

  return (
    <div className="p-4 md:p-12">
      <HeroWithSearch />
      <div className="mx-auto px-4 grid lg:grid-cols-4 gap-4 sm:grid-cols-1">
        <section className="my-8 col-span-3">
          <h2 className="font-bold text-3xl mb-6">Explore Products</h2>
          <div className="grid sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {exploreProducts.slice(0, 9).map((product) => (
              <Link key={product.id} href={`/products/${product.id}`}>
                <ProductCard
                  imageUrl={product.images[0] ?? "/error-image.png"}
                  altText={product.title}
                  title={product.title}
                  description={product.description}
                  discount={product.discountPercentage}
                  price={`${product.price}`}
                />
              </Link>
            ))}
          </div>
        </section>

        <section className="my-8 col-span-1">
          <h2 className="font-bold text-3xl mb-6 sm:text-left">
            Explore Categories
          </h2>
          <div className="flex lg:flex-col gap-6 sm:flex-row flex-wrap">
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
      <h2 className="font-bold text-3xl my-8">Featured Products</h2>
      <FeaturedArea products={products} />
    </div>
  );
}
