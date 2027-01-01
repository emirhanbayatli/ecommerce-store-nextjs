import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[75vh] px-4 bg-gray-50 dark:bg-zinc-950 text-center">
      <p className="text-7xl font-extrabold text-indigo-600 dark:text-indigo-400">
        404
      </p>
      <h1 className="mt-4 text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-50">
        Page Not Found
      </h1>
      <p className="mt-2 max-w-md text-sm text-gray-500 dark:text-zinc-400">
        The page you are looking for might have been moved or no longer exists.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors"
      >
        Go Home Page
      </Link>
    </div>
  );
}
