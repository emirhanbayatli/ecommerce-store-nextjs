import { LoadingSpinner } from "./components/LoadingSpinner";

export default function Loading() {
  return (
    <div className="min-h-[70vh] bg-gray-50 dark:bg-zinc-950 px-4 sm:px-6 lg:px-8 py-16 flex flex-col items-center justify-center gap-12 animate-fade-in">
      <LoadingSpinner />
      <div
        aria-hidden="true"
        className="w-full max-w-6xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
      >
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3 animate-pulse"
          >
            <div className="h-36 rounded-xl bg-gray-200/70 dark:bg-zinc-800" />
            <div className="h-3 w-1/3 rounded bg-gray-200/70 dark:bg-zinc-800" />
            <div className="h-4 w-3/4 rounded bg-gray-200/70 dark:bg-zinc-800" />
            <div className="h-6 w-1/2 rounded bg-gray-200/70 dark:bg-zinc-800" />
          </div>
        ))}
      </div>
    </div>
  );
}
