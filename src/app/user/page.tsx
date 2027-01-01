"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Heart,
  MapPin,
  Package,
  Phone,
  Save,
  Shield,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  useAuthContext,
  useAuthDispatchContext,
} from "../AuthContextProvider";
import { useWishlistContext } from "../WishlistContextProvider";
import { useLocaleContext } from "../LocaleContextProvider";
import { updateUserProfileAction } from "../actions/user/profile";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || "U";
}

function ProfileForm() {
  const { user } = useAuthContext();
  const setUser = useAuthDispatchContext();
  const { t } = useLocaleContext();

  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const result = await updateUserProfileAction({
        firstName,
        lastName,
        phone,
      });
      if (!result.success || !result.profile) {
        toast.error(result.message);
        return;
      }
      setUser((prev) =>
        prev
          ? {
              ...prev,
              firstName: result.profile!.firstName,
              lastName: result.profile!.lastName,
              fullName: result.profile!.fullName,
              phone: result.profile!.phone,
            }
          : prev,
      );
      toast.success(result.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 shadow-sm space-y-5"
    >
      <div>
        <h2 className="text-lg font-bold text-gray-900 dark:text-zinc-100">
          {t("user.personalInfo")}
        </h2>
        <p className="text-sm text-gray-500 dark:text-zinc-400">
          {t("user.personalInfoHint")}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="profile-firstName"
            className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1"
          >
            First Name
          </label>
          <input
            id="profile-firstName"
            type="text"
            required
            minLength={2}
            maxLength={50}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="John"
            className="w-full rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label
            htmlFor="profile-lastName"
            className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1"
          >
            Last Name
          </label>
          <input
            id="profile-lastName"
            type="text"
            required
            minLength={2}
            maxLength={50}
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="Doe"
            className="w-full rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="profile-phone"
            className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1"
          >
            Phone Number
          </label>
          <div className="relative">
            <Phone
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <input
              id="profile-phone"
              type="tel"
              maxLength={25}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+90 555 123 4567"
              className="w-full rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 pl-9 pr-3.5 py-2.5 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
        <div>
          <label
            htmlFor="profile-email"
            className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1"
          >
            Email Address
          </label>
          <input
            id="profile-email"
            type="email"
            readOnly
            value={user?.email ?? ""}
            className="w-full rounded-xl border border-gray-200 dark:border-zinc-800 bg-gray-100 dark:bg-zinc-800/60 px-3.5 py-2.5 text-sm text-gray-500 dark:text-zinc-400 cursor-not-allowed"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 px-5 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
        >
          <Save size={16} aria-hidden="true" />
          {saving ? t("user.saving") : t("user.saveChanges")}
        </button>
      </div>
    </form>
  );
}

export default function User() {
  const { user, role } = useAuthContext();
  const { wishlist } = useWishlistContext();
  const { t } = useLocaleContext();
  const displayName =
    user?.fullName || user?.firstName || user?.email?.split("@")[0] || "Guest";
  const isAdmin = role === "admin" || role === "superAdmin";
  const profileKey = `${user?.id ?? "guest"}-${user?.firstName ?? ""}-${user?.lastName ?? ""}-${user?.phone ?? ""}`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 min-h-[70vh] space-y-8">
      <div className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-bold text-lg">
            {user ? getInitials(displayName) : <UserIcon size={26} aria-hidden="true" />}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-50">
              {t("user.welcome")}, {displayName}
            </h1>
            <p className="text-sm text-gray-500 dark:text-zinc-400">
              {user?.email ?? "Manage your account, orders, and saved items"}
            </p>
          </div>
        </div>
        {isAdmin && (
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white transition-colors"
          >
            <Shield size={16} aria-hidden="true" />
            Admin Dashboard
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Link
          href="/user/orders"
          className="group rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-md transition-all"
        >
          <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
            <Package size={22} aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
            {t("order.title")}
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
            {t("user.ordersDesc")}
          </p>
        </Link>

        <Link
          href="/user/addresses"
          className="group rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm hover:border-emerald-400 dark:hover:border-emerald-500 hover:shadow-md transition-all"
        >
          <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
            <MapPin size={22} aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
            {t("address.title")}
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
            {t("user.addressesDesc")}
          </p>
        </Link>

        <Link
          href="/user/wishlist"
          className="group rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm hover:border-rose-400 dark:hover:border-rose-500 hover:shadow-md transition-all"
        >
          <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-500 dark:text-rose-400">
            <Heart size={22} aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-zinc-100 group-hover:text-rose-500 dark:group-hover:text-rose-400">
            {t("wishlist.title")}
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
            {wishlist.length} {t("user.wishlistDesc")}
          </p>
        </Link>
      </div>

      {user && <ProfileForm key={profileKey} />}
    </div>
  );
}
