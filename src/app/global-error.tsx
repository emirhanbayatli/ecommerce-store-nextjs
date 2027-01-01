"use client";

import { useEffect } from "react";
import { logger } from "@/utils/logger";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    logger.error("global-error", "Critical root layout error", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex flex-col items-center justify-center min-h-screen bg-gray-50 px-4 text-center gap-4 font-sans">
        <h1 className="text-3xl font-bold text-gray-900">
          Application Error
        </h1>
        <p className="text-gray-600 max-w-md">
          We ran into an unexpected problem. Please try again.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg"
        >
          Try Again
        </button>
      </body>
    </html>
  );
}
