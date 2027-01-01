"use client";

import { useEffect } from "react";
import Link from "next/link";
import { logger } from "@/utils/logger";

export default function AppError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    logger.error("app/error", "Unhandled route error boundary triggered", error);
  }, [error]);

  const message =
    error instanceof Error
      ? error.message
      : "An unexpected error occurred while loading this page.";

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center gap-4">
      <h1 className="text-3xl font-bold text-gray-900">Something went wrong</h1>
      <p className="text-gray-600 max-w-md">{message}</p>
      <div className="flex flex-wrap gap-3 mt-2">
        <button
          type="button"
          onClick={() => retry()}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="px-5 py-2.5 border border-gray-300 hover:bg-gray-100 text-gray-800 font-medium rounded-lg transition-colors"
        >
          Go Home
        </Link>
      </div>
    </div>
  );
}
