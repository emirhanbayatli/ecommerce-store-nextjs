"use client";

import { useEffect } from "react";
import Link from "next/link";
import { logger } from "@/utils/logger";

export default function CartError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    logger.error("cart/error", "Cart route error", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center gap-4">
      <h1 className="text-2xl font-bold text-gray-900">
        Something went wrong with your cart
      </h1>
      <p className="text-gray-600 max-w-md">
        {error instanceof Error
          ? error.message
          : "Your saved items are safe. Please try again."}
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg"
        >
          Retry
        </button>
        <Link
          href="/products"
          className="px-4 py-2 border border-gray-300 hover:bg-gray-100 text-gray-800 font-medium rounded-lg"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
