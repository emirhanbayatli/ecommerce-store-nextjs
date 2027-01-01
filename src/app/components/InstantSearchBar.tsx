"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { searchProductsAction } from "@/app/actions/admin/products";
import { CURRENCY_SYMBOL, discountCalculation } from "@/utils/uiUtils";
import { logger } from "@/utils/logger";
import { useLocaleContext } from "../LocaleContextProvider";

interface SearchResultItem {
  id: string;
  title: string;
  category: string;
  price: number;
  discountPercentage: number;
  imageUrl: string;
}

export function InstantSearchBar() {
  const router = useRouter();
  const { t } = useLocaleContext();
  const [query, setQuery] = useState("");
  const [rawResults, setRawResults] = useState<SearchResultItem[]>([]);
  const [resolvedQuery, setResolvedQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchRef = useRef<HTMLDivElement>(null);

  const trimmedQuery = query.trim();
  const isQueryActive = trimmedQuery.length >= 2;
  const isSearching = isQueryActive && resolvedQuery !== trimmedQuery;
  const results = isQueryActive && !isSearching ? rawResults : [];

  useEffect(() => {
    if (trimmedQuery.length < 2) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const items = await searchProductsAction(trimmedQuery);
        if (!cancelled) {
          setRawResults(items);
          setActiveIndex(-1);
          setResolvedQuery(trimmedQuery);
        }
      } catch (error) {
        logger.warn("InstantSearchBar", "Search request failed", error);
        if (!cancelled) {
          setRawResults([]);
          setResolvedQuery(trimmedQuery);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmedQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setIsFocused(false);
      setActiveIndex(-1);
      return;
    }
    if (!isFocused || results.length === 0) {
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      const target = results[activeIndex];
      setIsFocused(false);
      router.push(`/products/${target.id}`);
    }
  };

  const listboxId = "instant-search-listbox";

  return (
    <div ref={searchRef} className="relative w-full max-w-2xl mx-auto">
      <div className="relative">
        <Search
          aria-hidden="true"
          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
          size={20}
        />
        <input
          type="text"
          role="combobox"
          aria-label="Search products"
          aria-autocomplete="list"
          aria-expanded={isFocused}
          aria-controls={listboxId}
          aria-activedescendant={
            activeIndex >= 0 && results[activeIndex]
              ? `search-option-${results[activeIndex].id}`
              : undefined
          }
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onKeyDown={handleKeyDown}
          placeholder={t("search.placeholder")}
          className="w-full pl-11 pr-10 py-3 sm:py-4 text-base sm:text-lg bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 border-2 border-gray-200 dark:border-zinc-700 rounded-full shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-400 transition-all"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setRawResults([]);
              setResolvedQuery("");
              setActiveIndex(-1);
            }}
            aria-label="Clear search"
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {isFocused && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute top-full mt-2 w-full bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl overflow-hidden z-20 text-left border border-gray-200 dark:border-zinc-800 animate-fade-in"
        >
          {isSearching ? (
            <div className="p-4 text-center text-gray-500 dark:text-zinc-400">
              {t("search.searching")}
            </div>
          ) : results.length > 0 ? (
            <ul>
              {results.map((product, index) => (
                <li
                  key={product.id}
                  id={`search-option-${product.id}`}
                  role="option"
                  aria-selected={index === activeIndex}
                >
                  <Link
                    href={`/products/${product.id}`}
                    onClick={() => setIsFocused(false)}
                    className={`flex items-center gap-4 p-3 transition-colors ${
                      index === activeIndex
                        ? "bg-indigo-50 dark:bg-indigo-950/60"
                        : "hover:bg-gray-100 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <Image
                      src={product.imageUrl}
                      alt={product.title}
                      width={50}
                      height={50}
                      className="rounded-lg object-cover w-12 h-12 bg-gray-50 dark:bg-zinc-800"
                    />
                    <div className="flex-grow min-w-0">
                      <p className="font-semibold text-gray-900 dark:text-zinc-100 truncate">
                        {product.title}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-zinc-400">
                        {CURRENCY_SYMBOL}
                        {discountCalculation(
                          product.price,
                          product.discountPercentage,
                        )}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4 text-center text-gray-500 dark:text-zinc-400">
              {query.trim().length >= 2
                ? t("search.noResults")
                : t("search.startTyping")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
