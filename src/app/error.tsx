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
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center gap-4 bg-gray-50 dark:bg-zinc-950">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-zinc-50">
        Something went wrong
      </h1>
      <p className="text-gray-600 dark:text-zinc-400 max-w-md">{message}</p>
      <div className="flex flex-wrap justify-center gap-3 mt-2">
        <button
          type="button"
          onClick={() => retry()}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition-colors cursor-pointer"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="px-5 py-2.5 border border-gray-300 dark:border-zinc-700 hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-800 dark:text-zinc-200 font-medium rounded-xl transition-colors"
        >
          Go Home
        </Link>
      </div>
    </div>
  );
}
