import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ShieldCheckIcon,
  ArrowUturnLeftIcon,
  TruckIcon,
  TagIcon,
  ArrowsPointingOutIcon,
} from "@heroicons/react/24/outline";
import ItemDesc from "@/app/components/ItemDesc";
import { AvailabilityStatus } from "@/types/types";
import { getCachedProductById } from "@/lib/server/productsData";
import {
  CURRENCY,
  discountCalculation,
  showStar,
} from "../../../utils/uiUtils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ productId: string }>;
}): Promise<Metadata> {
  const { productId } = await params;
  const product = await getCachedProductById(productId);

  if (!product) {
    return {
      title: "Product Not Found",
      robots: { index: false, follow: false },
    };
  }

  const image = product.images[0] ?? "/error-image.png";
  return {
    title: product.title,
    description: product.description.slice(0, 160),
    alternates: {
      canonical: `/products/${product.id}`,
    },
    openGraph: {
      title: product.title,
      description: product.description.slice(0, 160),
      images: [{ url: image, alt: product.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: product.title,
      description: product.description.slice(0, 160),
      images: [image],
    },
  };
}

function getInitials(name: string): string {
  const names = name.trim().split(/\s+/);
  if (names.length > 1) {
    return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
}

export default async function ProductDetails({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  const product = await getCachedProductById(productId);

  if (!product) {
    notFound();
  }

  const reviews = product.reviews;
  const dimensions = product.dimensions;
  const finalPrice = discountCalculation(
    product.price,
    product.discountPercentage,
  );
  const inStock =
    product.stock > 0 &&
    product.availabilityStatus !== AvailabilityStatus.OUT_OF_STOCK;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    image: product.images,
    sku: product.sku,
    brand: {
      "@type": "Brand",
      name: product.brand || "Generic",
    },
    offers: {
      "@type": "Offer",
      priceCurrency: CURRENCY.toUpperCase(),
      price: finalPrice,
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `/products/${product.id}`,
    },
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div>
        <ItemDesc
          stripePriceId={product.stripePriceId}
          id={productId}
          imgSrc={
            product.images.length > 0 ? product.images : ["/error-image.png"]
          }
          imgAlt={product.title}
          title={product.title}
          price={product.price}
          discount={product.discountPercentage}
          description={product.description}
          stock={product.stock}
          availabilityStatus={product.availabilityStatus}
          minimumOrderQuantity={product.minimumOrderQuantity}
          rating={`${
            product.rating !== undefined
              ? showStar(Number(product.rating))
              : showStar(0)
          }`}
        />
      </div>

      {reviews && reviews.length > 0 ? (
        <div className="p-6 max-w-7xl mx-auto mt-10 space-y-4">
          {reviews.map((review, index) => (
            <div
              key={`${review.reviewerName}-${index}`}
              className="flex gap-4 p-5 bg-white border border-gray-200 rounded-lg"
            >
              <div className="flex-shrink-0 w-12 h-12 bg-indigo-100 text-indigo-600 font-bold rounded-full flex items-center justify-center">
                {getInitials(review.reviewerName)}
              </div>

              <div className="w-full">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">
                      {review.reviewerName}
                    </p>
                  </div>
                  <div className="text-yellow-500">
                    {showStar(review.rating)}
                  </div>
                </div>

                <p className="text-gray-700 mt-2 mb-3">{review.comment}</p>

                <p className="text-xs text-gray-400 text-right">
                  {new Date(review.date).toLocaleDateString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-center text-gray-500 mt-6">No reviews yet.</p>
      )}

      <div className="flex flex-col md:flex-row gap-8 my-10 max-w-7xl mx-auto px-4">
        <section className="w-full md:w-1/2">
          <div className="bg-white p-6 rounded-lg border border-gray-200 h-full">
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <TruckIcon className="h-5 w-5 text-indigo-600" />
                  <h4 className="font-semibold text-gray-800">
                    Shipping Information
                  </h4>
                </div>
                <p className="text-sm text-gray-600 pl-7">
                  {product.shippingInformation}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <ArrowUturnLeftIcon className="h-5 w-5 text-indigo-600" />
                  <h4 className="font-semibold text-gray-800">Return Policy</h4>
                </div>
                <p className="text-sm text-gray-600 pl-7">
                  {product.returnPolicy}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <ShieldCheckIcon className="h-5 w-5 text-indigo-600" />
                  <h4 className="font-semibold text-gray-800">
                    Warranty Information
                  </h4>
                </div>
                <p className="text-sm text-gray-600 pl-7">
                  {product.warrantyInformation}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="w-full md:w-1/2">
          <div className="bg-white p-6 rounded-lg border border-gray-200 h-full">
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-gray-800 border-b pb-2 mb-4">
                Product Specifications
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between py-2">
                  <span className="font-medium text-gray-500 flex items-center gap-2">
                    <TagIcon className="h-4 w-4" /> Brand
                  </span>
                  <span className="text-gray-800 font-medium">
                    {product.brand || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="font-medium text-gray-500 flex items-center gap-2">
                    <ArrowsPointingOutIcon className="h-4 w-4" /> Height
                  </span>
                  <span className="text-gray-800">
                    {dimensions?.height ?? "N/A"} cm
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="font-medium text-gray-500 flex items-center gap-2">
                    <ArrowsPointingOutIcon className="h-4 w-4" /> Width
                  </span>
                  <span className="text-gray-800">
                    {dimensions?.width ?? "N/A"} cm
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="font-medium text-gray-500 flex items-center gap-2">
                    <ArrowsPointingOutIcon className="h-4 w-4" /> Depth
                  </span>
                  <span className="text-gray-800">
                    {dimensions?.depth ?? "N/A"} cm
                  </span>
                </div>
              </div>
              <div className="pt-4 border-t">
                <Link
                  href="/products"
                  className="text-sm text-blue-600 hover:underline font-medium"
                >
                  ← Back to All Products
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
