"use client";

import { useEffect } from "react";
import Link from "next/link";
import { logger } from "@/utils/logger";

export default function AdminError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    logger.error("admin/error", "Admin panel error boundary triggered", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center gap-4 bg-gray-50 dark:bg-zinc-950">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-50">
        Unable to load admin view
      </h1>
      <p className="text-gray-600 dark:text-zinc-400 max-w-md">
        {error instanceof Error
          ? error.message
          : "Please check your permissions or try again."}
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl cursor-pointer"
        >
          Retry
        </button>
        <Link
          href="/admin"
          className="px-4 py-2 border border-gray-300 dark:border-zinc-700 hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-800 dark:text-zinc-200 font-medium rounded-xl"
        >
          Admin Dashboard
        </Link>
      </div>
    </div>
  );
}
