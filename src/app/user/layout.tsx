"use client";

import Link from "next/link";
import { ClipboardList, Heart, MapPin, User } from "lucide-react";
import { usePathname } from "next/navigation";
import { useAuthContext } from "../AuthContextProvider";
import { useWishlistContext } from "../WishlistContextProvider";
import { useLocaleContext } from "../LocaleContextProvider";
import { LoadingSpinner } from "../components/LoadingSpinner";
import SignIn from "./signIn/page";

const navLinks = [
  { href: "/user", labelKey: "user.profile" as const, icon: User },
  { href: "/user/orders", labelKey: "user.orders" as const, icon: ClipboardList },
  { href: "/user/addresses", labelKey: "user.addresses" as const, icon: MapPin },
  { href: "/user/wishlist", labelKey: "nav.wishlist" as const, icon: Heart },
];

const publicAuthRoutes = ["/user/signUp", "/user/reset-password", "/user/signIn"];

export default function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, loading } = useAuthContext();
  const { wishlist } = useWishlistContext();
  const { t } = useLocaleContext();

  if (publicAuthRoutes.includes(pathname)) {
    return <>{children}</>;
  }

  if (pathname === "/user/wishlist" && !user) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50 dark:bg-zinc-950">
        <LoadingSpinner />
      </div>
    );
  }

  if (!user) {
    return <SignIn />;
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-gray-50 dark:bg-zinc-950">
      <div className="hidden w-64 shrink-0 flex-col bg-white dark:bg-zinc-900 border-r border-gray-200 dark:border-zinc-800 p-4 md:flex">
        <nav className="flex-1" aria-label="Account navigation">
          <ul className="space-y-1.5">
            {navLinks.map((link) => {
              const isActive =
                link.href === "/user"
                  ? pathname === "/user"
                  : pathname === link.href ||
                    pathname.startsWith(`${link.href}/`);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 hover:text-gray-900 dark:hover:text-zinc-100"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <link.icon size={19} aria-hidden="true" />
                      <span>{t(link.labelKey)}</span>
                    </span>
                    {link.href === "/user/wishlist" && wishlist.length > 0 && (
                      <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                        {wishlist.length}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <nav
        aria-label="Account navigation mobile"
        className="md:hidden sticky top-14 z-10 bg-white dark:bg-zinc-900 border-b border-gray-200 dark:border-zinc-800 px-3 py-2 overflow-x-auto whitespace-nowrap"
      >
        <ul className="flex items-center gap-2">
          {navLinks.map((link) => {
            const isActive =
              link.href === "/user"
                ? pathname === "/user"
                : pathname === link.href ||
                  pathname.startsWith(`${link.href}/`);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 hover:bg-gray-200 dark:hover:bg-zinc-700"
                  }`}
                >
                  <link.icon size={14} aria-hidden="true" />
                  <span>{t(link.labelKey)}</span>
                  {link.href === "/user/wishlist" && wishlist.length > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                        isActive
                          ? "bg-white/25 text-white"
                          : "bg-rose-500 text-white"
                      }`}
                    >
                      {wishlist.length}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex-1 min-w-0">
        <div className="p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
