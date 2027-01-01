"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ClipboardList,
  Globe,
  Heart,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Shield,
  ShoppingCart,
  Sun,
  User,
  X,
} from "lucide-react";
import {
  Menu as HeadlessMenu,
  MenuButton,
  MenuItem,
  MenuItems,
} from "@headlessui/react";
import { allCategories } from "@/types/types";
import { toCategorySlug } from "@/utils/uiUtils";
import { useCartContext } from "../CartContextProvider";
import { useAuthContext } from "../AuthContextProvider";
import { useThemeContext } from "../ThemeContextProvider";
import { useWishlistContext } from "../WishlistContextProvider";
import { useLocaleContext } from "../LocaleContextProvider";
import { CartDrawer } from "./CartDrawer";

export default function Navbar() {
  const pathname = usePathname();
  const auth = useAuthContext();
  const cart = useCartContext();
  const { theme, toggleTheme } = useThemeContext();
  const { wishlist } = useWishlistContext();
  const { locale, toggleLocale, t } = useLocaleContext();

  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const wishlistCount = wishlist.length;
  const userName =
    auth.user?.firstName ||
    auth.user?.fullName ||
    auth.user?.email?.split("@")[0] ||
    "User";
  const userInitials = (() => {
    const source = auth.user?.fullName || userName;
    const parts = source.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  })();
  const isAdmin = auth.role === "admin" || auth.role === "superAdmin";

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const linkClass = (href: string) =>
    pathname === href || (href !== "/" && pathname?.startsWith(`${href}/`))
      ? "text-indigo-600 dark:text-indigo-400 font-semibold"
      : "text-gray-700 dark:text-zinc-300 hover:text-indigo-600 dark:hover:text-indigo-400";

  return (
    <>
      <nav
        aria-label="Main navigation"
        className="bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md border-b border-gray-200 dark:border-zinc-800 sticky top-0 z-50 transition-colors"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-gray-900 dark:text-zinc-50 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
                <ShoppingCart size={16} aria-hidden="true" />
              </span>
              <span>E-Commerce</span>
            </Link>

            <ul className="hidden md:flex items-center gap-5 text-sm font-medium">
              <li>
                <HeadlessMenu as="div" className="relative">
                  <MenuButton className="inline-flex items-center gap-1 cursor-pointer text-gray-700 dark:text-zinc-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                    {t("nav.categories")}
                    <ChevronDown
                      size={15}
                      className="text-gray-400 dark:text-zinc-500"
                      aria-hidden="true"
                    />
                  </MenuButton>
                  <MenuItems
                    transition
                    className="absolute left-0 mt-2 w-56 origin-top-left rounded-xl bg-white dark:bg-zinc-900 shadow-lg ring-1 ring-black/5 dark:ring-zinc-800 focus:outline-none data-closed:scale-95 data-closed:opacity-0 data-enter:duration-100 data-enter:ease-out data-leave:duration-75 data-leave:ease-in overflow-hidden"
                  >
                    <div className="py-1">
                      {allCategories.map((category) => (
                        <MenuItem key={category}>
                          <Link
                            href={`/categories/${toCategorySlug(category)}`}
                            className="block px-4 py-2 text-sm text-gray-700 dark:text-zinc-300 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-zinc-800 dark:hover:text-indigo-300 transition-colors"
                          >
                            {category}
                          </Link>
                        </MenuItem>
                      ))}
                    </div>
                  </MenuItems>
                </HeadlessMenu>
              </li>

              <li>
                <Link
                  href="/products"
                  className={`transition-colors ${linkClass("/products")}`}
                >
                  {t("nav.products")}
                </Link>
              </li>

              <li>
                <Link
                  href="/compare"
                  className={`transition-colors ${linkClass("/compare")}`}
                >
                  {t("nav.compare")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="hidden md:flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLocale}
              aria-label="Toggle language"
              className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-gray-200 dark:border-zinc-700 text-xs font-bold uppercase text-gray-700 dark:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Globe size={14} aria-hidden="true" />
              <span>{locale === "en" ? "TR" : "EN"}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? t("nav.lightMode") : t("nav.darkMode")
              }
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun size={18} aria-hidden="true" />
              ) : (
                <Moon size={18} aria-hidden="true" />
              )}
            </button>

            <Link
              href="/user/wishlist"
              aria-label={
                wishlistCount > 0
                  ? `${t("nav.wishlist")} (${wishlistCount})`
                  : t("nav.wishlist")
              }
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <Heart size={18} aria-hidden="true" />
              {wishlistCount > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-rose-500 text-white text-[10px] font-bold min-w-4 h-4 px-1 flex items-center justify-center rounded-full">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={
                totalCount > 0
                  ? `${t("nav.cart")} (${totalCount})`
                  : t("nav.cart")
              }
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <ShoppingCart size={18} aria-hidden="true" />
              {totalCount > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-indigo-600 text-white text-[10px] font-bold min-w-4 h-4 px-1 flex items-center justify-center rounded-full">
                  {totalCount}
                </span>
              )}
            </button>

            <div className="h-5 w-px bg-gray-200 dark:bg-zinc-800 mx-1" />

            {auth.loading && !auth.user ? (
              <div
                aria-hidden="true"
                className="h-9 w-24 rounded-full bg-gray-200 dark:bg-zinc-800 animate-pulse"
              />
            ) : auth.user ? (
              <HeadlessMenu as="div" className="relative">
                <MenuButton className="inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-full border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-900 text-sm font-medium text-gray-800 dark:text-zinc-100 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors cursor-pointer">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
                    {userInitials}
                  </span>
                  <span className="max-w-28 truncate">{userName}</span>
                  <ChevronDown
                    size={14}
                    className="text-gray-400"
                    aria-hidden="true"
                  />
                </MenuButton>
                <MenuItems
                  transition
                  className="absolute right-0 mt-2 w-56 origin-top-right rounded-xl bg-white dark:bg-zinc-900 shadow-xl ring-1 ring-black/5 dark:ring-zinc-800 focus:outline-none data-closed:scale-95 data-closed:opacity-0 data-enter:duration-100 data-enter:ease-out data-leave:duration-75 data-leave:ease-in overflow-hidden py-1"
                >
                  <div className="px-4 py-2.5 border-b border-gray-100 dark:border-zinc-800">
                    <p className="text-sm font-semibold text-gray-900 dark:text-zinc-100 truncate">
                      {auth.user.fullName || userName}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-zinc-400 truncate">
                      {auth.user.email}
                    </p>
                  </div>
                  <MenuItem>
                    <Link
                      href="/user"
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800"
                    >
                      <User size={15} aria-hidden="true" />
                      <span>{t("user.profile")}</span>
                    </Link>
                  </MenuItem>
                  <MenuItem>
                    <Link
                      href="/user/orders"
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800"
                    >
                      <ClipboardList size={15} aria-hidden="true" />
                      <span>{t("user.orders")}</span>
                    </Link>
                  </MenuItem>
                  <MenuItem>
                    <Link
                      href="/user/addresses"
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800"
                    >
                      <MapPin size={15} aria-hidden="true" />
                      <span>{t("user.addresses")}</span>
                    </Link>
                  </MenuItem>
                  <MenuItem>
                    <Link
                      href="/user/wishlist"
                      className="flex items-center justify-between px-4 py-2 text-sm text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800"
                    >
                      <span className="flex items-center gap-2.5">
                        <Heart size={15} aria-hidden="true" />
                        <span>{t("nav.wishlist")}</span>
                      </span>
                      {wishlistCount > 0 && (
                        <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {wishlistCount}
                        </span>
                      )}
                    </Link>
                  </MenuItem>
                  {isAdmin && (
                    <MenuItem>
                      <Link
                        href="/admin"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                      >
                        <Shield size={15} aria-hidden="true" />
                        <span>{t("nav.admin")}</span>
                      </Link>
                    </MenuItem>
                  )}
                  <div className="my-1 border-t border-gray-100 dark:border-zinc-800" />
                  <MenuItem>
                    <button
                      type="button"
                      onClick={auth.logout}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                    >
                      <LogOut size={15} aria-hidden="true" />
                      <span>{t("nav.signOut")}</span>
                    </button>
                  </MenuItem>
                </MenuItems>
              </HeadlessMenu>
            ) : (
              <Link
                data-testid="signIn-btn-navbar"
                href="/user/signIn"
                className="inline-flex h-9 items-center rounded-full bg-indigo-600 hover:bg-indigo-700 px-4 text-sm font-semibold text-white transition-colors"
              >
                {t("nav.signIn")}
              </Link>
            )}
          </div>

          <div className="flex md:hidden items-center gap-1">
            <button
              type="button"
              onClick={toggleLocale}
              aria-label="Toggle language"
              className="h-9 px-2 rounded-lg border border-gray-200 dark:border-zinc-700 text-xs font-bold uppercase text-gray-700 dark:text-zinc-200 cursor-pointer"
            >
              {locale === "en" ? "TR" : "EN"}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? t("nav.lightMode") : t("nav.darkMode")
              }
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun size={18} aria-hidden="true" />
              ) : (
                <Moon size={18} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={
                totalCount > 0
                  ? `${t("nav.cart")} (${totalCount})`
                  : t("nav.cart")
              }
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <ShoppingCart size={19} aria-hidden="true" />
              {totalCount > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-indigo-600 text-white text-[10px] font-bold min-w-4 h-4 px-1 flex items-center justify-center rounded-full">
                  {totalCount}
                </span>
              )}
            </button>
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer"
              aria-label="Toggle navigation menu"
              aria-expanded={isMenuOpen}
              aria-controls="mobile-nav-menu"
              onClick={() => setIsMenuOpen((prev) => !prev)}
            >
              {isMenuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>

        {isMenuOpen && (
          <div
            id="mobile-nav-menu"
            className="md:hidden border-t border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-900 animate-slide-down"
          >
            <ul className="flex flex-col gap-2 p-4 text-sm font-medium text-gray-700 dark:text-zinc-200">
              <li>
                <HeadlessMenu as="div" className="relative w-full">
                  <MenuButton className="flex w-full justify-between items-center py-2 hover:text-indigo-600 dark:hover:text-indigo-400">
                    {t("nav.categories")}
                    <ChevronDown size={16} className="text-gray-400" />
                  </MenuButton>
                  <MenuItems
                    transition
                    className="mt-1 w-full origin-top rounded-xl bg-white dark:bg-zinc-950 shadow-lg ring-1 ring-black/5 dark:ring-zinc-800 focus:outline-none data-closed:scale-95 data-closed:opacity-0 data-enter:duration-100 data-enter:ease-out data-leave:duration-75 data-leave:ease-in"
                  >
                    <div className="py-1">
                      {allCategories.map((category) => (
                        <MenuItem key={category}>
                          <Link
                            onClick={() => setIsMenuOpen(false)}
                            href={`/categories/${toCategorySlug(category)}`}
                            className="block px-4 py-2 text-sm text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800"
                          >
                            {category}
                          </Link>
                        </MenuItem>
                      ))}
                    </div>
                  </MenuItems>
                </HeadlessMenu>
              </li>

              <li>
                <Link
                  onClick={() => setIsMenuOpen(false)}
                  href="/products"
                  className="block py-2 hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  {t("nav.products")}
                </Link>
              </li>

              <li>
                <Link
                  onClick={() => setIsMenuOpen(false)}
                  href="/user/wishlist"
                  className="flex items-center justify-between py-2 hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  <span>{t("nav.wishlist")}</span>
                  {wishlistCount > 0 && (
                    <span className="rounded-full bg-rose-500 px-2 py-0.5 text-xs font-semibold text-white">
                      {wishlistCount}
                    </span>
                  )}
                </Link>
              </li>

              <li>
                <Link
                  onClick={() => setIsMenuOpen(false)}
                  href="/compare"
                  className="block py-2 hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  {t("nav.compare")}
                </Link>
              </li>

              {isAdmin && (
                <li>
                  <Link
                    onClick={() => setIsMenuOpen(false)}
                    href="/admin"
                    className="flex items-center gap-2 py-2 text-indigo-600 dark:text-indigo-400"
                  >
                    <Shield size={15} aria-hidden="true" />
                    {t("nav.admin")}
                  </Link>
                </li>
              )}

              <div className="my-1 border-t border-gray-200 dark:border-zinc-800" />

              {auth.loading && !auth.user ? (
                <div className="h-9 w-full rounded-lg bg-gray-200 dark:bg-zinc-800 animate-pulse" />
              ) : auth.user ? (
                <>
                  <li>
                    <Link
                      onClick={() => setIsMenuOpen(false)}
                      href="/user"
                      className="flex items-center gap-2.5 py-2 hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
                        {userInitials}
                      </span>
                      <span>{userName}</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      onClick={() => setIsMenuOpen(false)}
                      href="/user/orders"
                      className="block py-2 hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      {t("user.orders")}
                    </Link>
                  </li>
                  <li>
                    <Link
                      onClick={() => setIsMenuOpen(false)}
                      href="/user/addresses"
                      className="block py-2 hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      {t("user.addresses")}
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        auth.logout();
                      }}
                      className="block py-2 text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      {t("nav.signOut")}
                    </button>
                  </li>
                </>
              ) : (
                <li>
                  <Link
                    onClick={() => setIsMenuOpen(false)}
                    href="/user/signIn"
                    className="block w-full text-center rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white"
                  >
                    {t("nav.signIn")}
                  </Link>
                </li>
              )}
            </ul>
          </div>
        )}
      </nav>

      <CartDrawer open={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </>
  );
}
