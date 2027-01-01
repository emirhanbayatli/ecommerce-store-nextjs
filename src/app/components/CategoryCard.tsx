"use client";

import { useLocaleContext } from "../LocaleContextProvider";

interface CategoryCardProps {
  title: string;
  imageUrl: string;
}

export function CategoryCard({ title, imageUrl }: CategoryCardProps) {
  const { t } = useLocaleContext();

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-gray-200/80 dark:border-zinc-800 h-56 w-full shadow-sm hover:shadow-lg transition-all duration-300">
      <div
        className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
        style={{ backgroundImage: `url('${imageUrl}')` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
        aria-hidden="true"
      />
      <div className="relative z-10 flex h-full flex-col justify-end p-5 gap-2">
        <p className="text-white text-lg font-bold leading-snug">{title}</p>
        <span className="inline-flex items-center gap-1 text-indigo-300 text-sm font-medium group-hover:translate-x-1 transition-transform">
          {t("category.shopNow")}
        </span>
      </div>
    </div>
  );
}
