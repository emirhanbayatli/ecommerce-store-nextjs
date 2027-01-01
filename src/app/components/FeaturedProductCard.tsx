"use client";
import Image from "next/image";
import { CURRENCY_SYMBOL, discountCalculation } from "@/utils/uiUtils";
import { useLocaleContext } from "../LocaleContextProvider";

interface FeaturedProductCardProps {
  category: string;
  title: string;
  description: string;
  price: number;
  discount?: number;
  imageUrl: string;
  imageAlt: string;
  buttonText: string;
  imagePosition: "left" | "right";
}

export default function FeaturedProductCard({
  category,
  title,
  description,
  price,
  discount,
  imageUrl,
  imageAlt,
  imagePosition,
}: FeaturedProductCardProps) {
  const { t } = useLocaleContext();
  const hasDiscount = typeof discount === "number" && discount > 0;

  return (
    <div className="group lg:col-span-2 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200/80 dark:border-zinc-800 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col md:flex-row">
      <div
        className={`relative w-full md:w-1/2 h-80 md:min-h-80 bg-gray-50 dark:bg-zinc-800/60 overflow-hidden ${
          imagePosition === "right" ? "md:order-2" : ""
        }`}
      >
        <Image
          alt={imageAlt}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          src={imageUrl || "/error-image.png"}
        />
        {hasDiscount && (
          <span className="absolute top-4 left-4 inline-flex items-center rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white shadow-sm">
            -{Math.round(discount)}%
          </span>
        )}
      </div>
      <div
        className={`p-8 flex flex-col justify-center md:w-1/2 ${
          imagePosition === "right" ? "md:order-1" : ""
        }`}
      >
        <p className="text-indigo-600 dark:text-indigo-400 text-xs uppercase tracking-wider font-semibold mb-2">
          {category}
        </p>
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-50 mb-4 leading-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
          {title}
        </h2>
        <p className="text-gray-600 dark:text-zinc-400 text-sm sm:text-base mb-6 line-clamp-3 leading-relaxed">
          {description}
        </p>
        <div className="flex items-baseline gap-3">
          {hasDiscount ? (
            <>
              <p className="text-gray-900 dark:text-zinc-50 font-bold text-3xl">
                {CURRENCY_SYMBOL + discountCalculation(Number(price), discount)}
              </p>
              <p className="text-gray-400 dark:text-zinc-500 font-light text-lg line-through">
                {CURRENCY_SYMBOL + price}
              </p>
            </>
          ) : (
            <p className="text-gray-900 dark:text-zinc-50 font-bold text-3xl">
              {CURRENCY_SYMBOL + price}
            </p>
          )}
        </div>
        <span className="mt-6 inline-flex items-center text-sm font-semibold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-1 transition-transform">
          {t("featured.exploreDetails")}
        </span>
      </div>
    </div>
  );
}
