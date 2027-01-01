"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitCompareArrows, X } from "lucide-react";
import { useCompareContext } from "../CompareContextProvider";
import { useLocaleContext } from "../LocaleContextProvider";

export function CompareBar() {
  const pathname = usePathname();
  const { compareIds, clearCompare } = useCompareContext();
  const { t } = useLocaleContext();

  if (compareIds.length === 0 || pathname === "/compare") {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-gray-200 dark:border-zinc-700 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md shadow-2xl px-4 py-3 flex items-center justify-between gap-3 animate-float-up">
      <div className="flex items-center gap-2.5 text-sm font-medium text-gray-900 dark:text-zinc-100">
        <GitCompareArrows
          size={18}
          className="text-indigo-600 dark:text-indigo-400 shrink-0"
          aria-hidden="true"
        />
        <span>
          <strong>{compareIds.length}</strong> {t("compare.selected")}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <Link
          href="/compare"
          className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
        >
          {t("compare.compareNow")}
        </Link>
        <button
          type="button"
          onClick={clearCompare}
          aria-label={t("compare.clear")}
          className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
