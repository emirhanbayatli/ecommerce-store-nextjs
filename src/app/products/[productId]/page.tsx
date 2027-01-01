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
import ProductCard from "@/app/components/ProductCard";
import { ProductReviewForm } from "@/app/components/ProductReviewForm";
import { TrackProductView } from "@/app/components/TrackProductView";
import { RecentlyViewedSection } from "@/app/components/RecentlyViewedSection";
import { AvailabilityStatus } from "@/types/types";
import {
  getCachedProductById,
  getCachedProducts,
} from "@/lib/server/productsData";
import { getServerLocale } from "@/i18n/server";
import { translate } from "@/i18n";
import {
  CURRENCY,
  discountCalculation,
  showStar,
  toCategorySlug,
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
  const [product, allProducts, locale] = await Promise.all([
    getCachedProductById(productId),
    getCachedProducts(),
    getServerLocale(),
  ]);
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);

  if (!product) {
    notFound();
  }

  const relatedProducts = allProducts
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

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
    <div className="pb-16">
      <TrackProductView productId={product.id} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <nav
        aria-label="Breadcrumb"
        className="max-w-6xl mx-auto px-4 pt-6 text-sm text-gray-500 dark:text-zinc-400"
      >
        <ol className="flex flex-wrap items-center gap-2">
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
              href={`/categories/${toCategorySlug(product.category)}`}
              className="hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              {product.category}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-medium text-gray-900 dark:text-zinc-100 truncate max-w-[260px]">
            {product.title}
          </li>
        </ol>
      </nav>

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

      <div className="flex flex-col md:flex-row gap-8 my-10 max-w-6xl mx-auto px-4">
        <section className="w-full md:w-1/2">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-gray-200 dark:border-zinc-800 h-full shadow-sm">
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <TruckIcon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  <h4 className="font-semibold text-gray-800 dark:text-zinc-100">
                    {t("product.shippingInfo")}
                  </h4>
                </div>
                <p className="text-sm text-gray-600 dark:text-zinc-400 pl-7">
                  {product.shippingInformation}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <ArrowUturnLeftIcon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  <h4 className="font-semibold text-gray-800 dark:text-zinc-100">
                    {t("product.returnPolicy")}
                  </h4>
                </div>
                <p className="text-sm text-gray-600 dark:text-zinc-400 pl-7">
                  {product.returnPolicy}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <ShieldCheckIcon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  <h4 className="font-semibold text-gray-800 dark:text-zinc-100">
                    {t("product.warrantyInfo")}
                  </h4>
                </div>
                <p className="text-sm text-gray-600 dark:text-zinc-400 pl-7">
                  {product.warrantyInformation}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="w-full md:w-1/2">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-gray-200 dark:border-zinc-800 h-full shadow-sm">
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-gray-800 dark:text-zinc-100 border-b border-gray-200 dark:border-zinc-800 pb-2 mb-4">
                {t("product.specifications")}
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between py-2">
                  <span className="font-medium text-gray-500 dark:text-zinc-400 flex items-center gap-2">
                    <TagIcon className="h-4 w-4" /> {t("product.brand")}
                  </span>
                  <span className="text-gray-800 dark:text-zinc-100 font-medium">
                    {product.brand || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="font-medium text-gray-500 dark:text-zinc-400 flex items-center gap-2">
                    <ArrowsPointingOutIcon className="h-4 w-4" />{" "}
                    {t("product.height")}
                  </span>
                  <span className="text-gray-800 dark:text-zinc-100">
                    {dimensions?.height ?? "N/A"} cm
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="font-medium text-gray-500 dark:text-zinc-400 flex items-center gap-2">
                    <ArrowsPointingOutIcon className="h-4 w-4" />{" "}
                    {t("product.width")}
                  </span>
                  <span className="text-gray-800 dark:text-zinc-100">
                    {dimensions?.width ?? "N/A"} cm
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="font-medium text-gray-500 dark:text-zinc-400 flex items-center gap-2">
                    <ArrowsPointingOutIcon className="h-4 w-4" />{" "}
                    {t("product.depth")}
                  </span>
                  <span className="text-gray-800 dark:text-zinc-100">
                    {dimensions?.depth ?? "N/A"} cm
                  </span>
                </div>
              </div>
              <div className="pt-4 border-t border-gray-200 dark:border-zinc-800">
                <Link
                  href="/products"
                  className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                >
                  {t("product.backToProducts")}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section className="max-w-6xl mx-auto px-4 mt-12 space-y-6">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-zinc-50">
            {t("product.reviewsTitle")} ({reviews?.length ?? 0})
          </h2>
        </div>

        <ProductReviewForm productId={product.id} />

        {reviews && reviews.length > 0 ? (
          <div className="space-y-4">
            {reviews.map((review, index) => (
              <div
                key={`${review.reviewerName}-${index}`}
                className="flex gap-4 p-5 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl shadow-sm"
              >
                <div className="flex-shrink-0 w-12 h-12 bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-bold rounded-full flex items-center justify-center">
                  {getInitials(review.reviewerName)}
                </div>

                <div className="w-full">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-gray-900 dark:text-zinc-100">
                      {review.reviewerName}
                    </p>
                    <div className="text-amber-500">
                      {showStar(review.rating)}
                    </div>
                  </div>

                  <p className="text-gray-700 dark:text-zinc-300 mt-2 mb-3">
                    {review.comment}
                  </p>

                  <p className="text-xs text-gray-400 dark:text-zinc-500 text-right">
                    {new Date(review.date).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-500 dark:text-zinc-400 py-6">
            {t("product.noReviews")}
          </p>
        )}
      </section>

      {relatedProducts.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 mt-16">
          <div className="flex items-end justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-zinc-50">
              {t("product.relatedTitle")}
            </h2>
            <Link
              href={`/categories/${toCategorySlug(product.category)}`}
              className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              {t("product.seeAll")} {product.category} →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((related) => (
              <ProductCard
                key={related.id}
                id={related.id}
                imageUrl={related.images[0] ?? "/error-image.png"}
                altText={related.title}
                title={related.title}
                description={related.description}
                price={`${related.price}`}
                discount={related.discountPercentage}
                stock={related.stock}
                rating={related.rating}
                category={related.category}
                stripePriceId={related.stripePriceId}
                availabilityStatus={related.availabilityStatus}
                minimumOrderQuantity={related.minimumOrderQuantity}
              />
            ))}
          </div>
        </section>
      )}

      <div className="max-w-6xl mx-auto px-4">
        <RecentlyViewedSection excludeId={product.id} maxItems={4} />
      </div>
    </div>
  );
}
