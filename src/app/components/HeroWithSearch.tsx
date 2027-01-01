"use client";

import Link from "next/link";
import { ShieldCheck, Truck, Award } from "lucide-react";
import { toCategorySlug } from "@/utils/uiUtils";
import { useLocaleContext } from "../LocaleContextProvider";
import { InstantSearchBar } from "./InstantSearchBar";

const quickCategories = [
  "Laptops",
  "Smartphones",
  "Smartwatches",
  "Computer Accessories",
  "Tablets",
  "Headphones",
];

export function HeroWithSearch() {
  const { t } = useLocaleContext();

  return (
    <section className="w-full rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-6 py-14 md:py-20 my-3 shadow-xs">
      <div className="mx-auto max-w-4xl text-center">
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-gray-900 dark:text-zinc-50 leading-tight">
          {t("hero.titlePrefix")}{" "}
          <span className="text-indigo-600 dark:text-indigo-400">
            {t("hero.titleHighlight")}
          </span>
        </h1>
        <p className="mt-5 max-w-2xl mx-auto text-base sm:text-lg text-gray-600 dark:text-zinc-400 leading-relaxed">
          {t("hero.subtitle")}
        </p>

        <div className="mt-8">
          <InstantSearchBar />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {quickCategories.map((label) => (
            <Link
              key={label}
              href={`/categories/${toCategorySlug(label)}`}
              className="rounded-full border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800/70 px-3.5 py-1.5 text-xs font-medium text-gray-700 dark:text-zinc-300 hover:border-indigo-500 hover:text-indigo-600 dark:hover:border-indigo-400 dark:hover:text-indigo-300 transition-colors"
            >
              {label}
            </Link>
          ))}
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-gray-200 dark:border-zinc-800 pt-7 text-sm">
          <div className="flex items-center justify-center gap-2.5 text-gray-700 dark:text-zinc-300">
            <Truck
              size={18}
              className="text-indigo-600 dark:text-indigo-400 shrink-0"
              aria-hidden="true"
            />
            <span className="font-medium">{t("hero.freeShipping")}</span>
          </div>
          <div className="flex items-center justify-center gap-2.5 text-gray-700 dark:text-zinc-300">
            <ShieldCheck
              size={18}
              className="text-indigo-600 dark:text-indigo-400 shrink-0"
              aria-hidden="true"
            />
            <span className="font-medium">{t("hero.secureCheckout")}</span>
          </div>
          <div className="flex items-center justify-center gap-2.5 text-gray-700 dark:text-zinc-300">
            <Award
              size={18}
              className="text-indigo-600 dark:text-indigo-400 shrink-0"
              aria-hidden="true"
            />
            <span className="font-medium">{t("hero.warranty")}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
