"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { searchProductsAction } from "@/app/actions/admin/products";
import { CURRENCY_SYMBOL, discountCalculation } from "@/utils/uiUtils";
import { logger } from "@/utils/logger";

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
          placeholder="Search for headphones, keyboards..."
          className="w-full pl-12 pr-10 py-4 text-lg bg-white border-2 border-gray-200 rounded-full shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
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
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {isFocused && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute top-full mt-2 w-full bg-white rounded-xl shadow-2xl overflow-hidden z-20 text-left border border-gray-100"
        >
          {isSearching ? (
            <div className="p-4 text-center text-gray-500">Searching...</div>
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
                        ? "bg-blue-50"
                        : "hover:bg-gray-100"
                    }`}
                  >
                    <Image
                      src={product.imageUrl}
                      alt={product.title}
                      width={50}
                      height={50}
                      className="rounded-md object-cover w-12 h-12"
                    />
                    <div className="flex-grow">
                      <p className="font-semibold text-gray-800">
                        {product.title}
                      </p>
                      <p className="text-sm text-gray-500">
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
            <div className="p-4 text-center text-gray-500">
              {query.trim().length >= 2
                ? "No products found."
                : "Start typing to see results."}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
