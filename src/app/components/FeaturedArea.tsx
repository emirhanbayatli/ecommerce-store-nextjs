import Link from "next/link";
import FeaturedProductCard from "./FeaturedProductCard";
import ProductCard from "./ProductCard";
import { Product } from "@/types/types";

interface FeaturedAreaProps {
  products: Product[];
}

export default function FeaturedArea({ products }: FeaturedAreaProps) {
  const featuredProducts = products.filter((product) =>
    product.status?.includes("Featured"),
  );

  return (
    <section>
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6">
        {featuredProducts.slice(0, 3).map((product, index) => {
          if (index === 2) {
            return (
              <Link
                key={product.id}
                className="contents"
                href={`/products/${product.id}`}
              >
                <FeaturedProductCard
                  imageUrl={product.images[0] ?? "/error-image.png"}
                  imageAlt={product.title}
                  title={product.title}
                  description={product.description}
                  price={product.price}
                  discount={product.discountPercentage}
                  buttonText="Add to Cart"
                  imagePosition="left"
                  category={product.category}
                />
              </Link>
            );
          }

          return (
            <ProductCard
              key={product.id}
              id={product.id}
              imageUrl={product.images[0] ?? "/error-image.png"}
              altText={product.title}
              title={product.title}
              description={product.description}
              price={product.price.toString()}
              discount={product.discountPercentage}
              stock={product.stock}
              rating={product.rating}
              category={product.category}
              stripePriceId={product.stripePriceId}
              availabilityStatus={product.availabilityStatus}
              minimumOrderQuantity={product.minimumOrderQuantity}
            />
          );
        })}

        {featuredProducts.slice(3, 6).map((product, index) => {
          if (index === 0) {
            return (
              <Link
                key={product.id}
                className="contents"
                href={`/products/${product.id}`}
              >
                <FeaturedProductCard
                  imageUrl={product.images[0] ?? "/error-image.png"}
                  imageAlt={product.title}
                  title={product.title}
                  description={product.description}
                  price={product.price}
                  discount={product.discountPercentage}
                  buttonText="Add to Cart"
                  imagePosition="left"
                  category={product.category}
                />
              </Link>
            );
          }

          return (
            <ProductCard
              key={product.id}
              id={product.id}
              imageUrl={product.images[0] ?? "/error-image.png"}
              altText={product.title}
              title={product.title}
              description={product.description}
              price={product.price.toString()}
              discount={product.discountPercentage}
              stock={product.stock}
              rating={product.rating}
              category={product.category}
              stripePriceId={product.stripePriceId}
              availabilityStatus={product.availabilityStatus}
              minimumOrderQuantity={product.minimumOrderQuantity}
            />
          );
        })}
      </div>
    </section>
  );
}
