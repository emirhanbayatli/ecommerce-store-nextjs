"use client";
import { useAuthContext } from "../AuthContextProvider";
import { useLocaleContext } from "../LocaleContextProvider";
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db, UserRoles } from "@/utils/firebase";
import { LoadingSpinner } from "../components/LoadingSpinner";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  ClipboardList,
  LayoutDashboard,
  Ticket,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { logger } from "@/utils/logger";
import SignIn from "../user/signIn/page";

const navLinks = [
  { href: "/admin", labelKey: "admin.dashboard" as const, icon: LayoutDashboard },
  { href: "/admin/products", labelKey: "admin.products" as const, icon: Boxes },
  { href: "/admin/orders", labelKey: "admin.orders" as const, icon: ClipboardList },
  { href: "/admin/customers", labelKey: "admin.customers" as const, icon: Users },
  { href: "/admin/coupons", labelKey: "admin.coupons" as const, icon: Ticket },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuthContext();
  const { t } = useLocaleContext();
  const [resolvedRole, setResolvedRole] = useState<{
    uid: string;
    role: string | null;
  } | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const uid = user?.id;
    if (!uid) return;

    let cancelled = false;
    const fetchUserRole = async () => {
      try {
        const docRef = doc(db, "users", uid);
        const docSnap = await getDoc(docRef);
        if (!cancelled) {
          setResolvedRole({
            uid,
            role: docSnap.exists()
              ? ((docSnap.data()?.role as string) ?? null)
              : null,
          });
        }
      } catch (err) {
        logger.error("AdminLayout", "Error fetching user role", err);
        if (!cancelled) {
          toast.error("Error fetching user role");
          setResolvedRole({ uid, role: null });
        }
      }
    };
    fetchUserRole();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const roleLoading = Boolean(user?.id && resolvedRole?.uid !== user.id);

  if (loading || roleLoading) {
    return (
      <div className="flex items-center justify-center w-full h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  if (!user) {
    return <SignIn />;
  }

  const role = resolvedRole?.uid === user.id ? resolvedRole.role : null;
  if (role !== UserRoles.ADMIN && role !== UserRoles.SUPER_ADMIN) {
    return (
      <div className="flex items-center justify-center w-full h-screen bg-gray-50 dark:bg-zinc-950">
        <div className="text-center p-6 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 shadow-md rounded-2xl">
          <p className="text-lg font-semibold text-red-600 dark:text-red-400 mb-4">
            Only admins can access this panel!
          </p>
          <Link
            href="/"
            className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition"
          >
            Go Home Page
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-zinc-950">
      <div className="hidden w-64 flex-col bg-white dark:bg-zinc-900 border-r border-gray-200 dark:border-zinc-800 p-4 md:flex">
        <div className="mb-6 flex items-center gap-3 px-2">
          <Boxes className="text-indigo-600 dark:text-indigo-400" size={28} />
          <h2 className="text-xl font-bold text-gray-800 dark:text-zinc-100">
            Admin Panel
          </h2>
        </div>
        <nav className="flex-1">
          <ul className="space-y-2">
            {navLinks.map((link) => {
              const isActive =
                link.href === "/admin"
                  ? pathname === "/admin"
                  : pathname === link.href ||
                    pathname?.startsWith(`${link.href}/`);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={`flex items-center gap-3 rounded-xl p-3 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 hover:text-gray-900 dark:hover:text-zinc-100"
                    }`}
                  >
                    <link.icon size={20} />
                    <span>{t(link.labelKey)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-10 bg-white dark:bg-zinc-900 border-b border-gray-200 dark:border-zinc-800 p-2 md:hidden">
          <div className="flex items-center justify-between px-2">
            <span className="font-bold text-gray-800 dark:text-zinc-100">
              Admin Panel
            </span>
          </div>
          <nav className="mt-2 overflow-x-auto whitespace-nowrap pb-2">
            <ul className="flex space-x-2">
              {navLinks.map((link) => {
                const isActive =
                  link.href === "/admin"
                    ? pathname === "/admin"
                    : pathname === link.href ||
                      pathname?.startsWith(`${link.href}/`);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-indigo-600 text-white"
                          : "bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 hover:bg-gray-200 dark:hover:bg-zinc-700"
                      }`}
                    >
                      <link.icon size={16} />
                      <span>{t(link.labelKey)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </header>

        <div className="p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
