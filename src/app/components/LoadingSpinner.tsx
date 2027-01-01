import { ShoppingCart } from "lucide-react";

interface LoadingSpinnerProps {
  label?: string;
}

export function LoadingSpinner({ label }: LoadingSpinnerProps) {
  return (
    <div
      data-testid="loading-spinner"
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-4 py-4 z-50"
    >
      <div className="relative flex h-16 w-16 items-center justify-center">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-[3px] border-gray-200 dark:border-zinc-800 border-t-indigo-600 dark:border-t-indigo-400 animate-spin"
        />
        <div
          aria-hidden="true"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm"
        >
          <ShoppingCart size={17} />
        </div>
      </div>

      <div className="flex items-center gap-1.5" aria-hidden="true">
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-bounce [animation-delay:-0.25s]" />
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-bounce [animation-delay:-0.12s]" />
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-bounce" />
      </div>

      {label ? (
        <p className="text-sm font-medium text-gray-600 dark:text-zinc-400">
          {label}
        </p>
      ) : (
        <span className="sr-only">Loading...</span>
      )}
    </div>
  );
}
