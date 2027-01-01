"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Boxes,
  DollarSign,
  ShoppingBag,
  Users,
} from "lucide-react";
import {
  AdminDashboardStats,
  getAdminDashboardStatsAction,
} from "../actions/admin/dashboard";
import { OrderStatus } from "@/types/types";
import { CURRENCY_SYMBOL } from "@/utils/uiUtils";
import { logger } from "@/utils/logger";
import { LoadingSpinner } from "../components/LoadingSpinner";

const statusBarColors: Record<OrderStatus, string> = {
  [OrderStatus.Pending]: "bg-amber-500",
  [OrderStatus.Paid]: "bg-blue-500",
  [OrderStatus.Shipped]: "bg-indigo-500",
  [OrderStatus.Delivered]: "bg-emerald-500",
  [OrderStatus.Canceled]: "bg-rose-500",
};

export default function AdminHome() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadStats() {
      try {
        const data = await getAdminDashboardStatsAction();
        if (!cancelled) {
          setStats(data);
        }
      } catch (err) {
        logger.error("AdminDashboard", "Failed to load dashboard stats", err);
        if (!cancelled) {
          setError("Unable to load dashboard metrics right now.");
        }
      }
    }
    loadStats();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-6 text-red-700 dark:text-red-300">
        {error}
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex justify-center py-20">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-50">
            Dashboard Overview
          </h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
            Live snapshot of revenue, orders, inventory, and customers
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white transition-colors"
        >
          + Add Product
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KpiCard
          title="Total Revenue"
          value={`${CURRENCY_SYMBOL}${stats.totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle="Excluding canceled orders"
          icon={DollarSign}
          accent="text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-400"
        />
        <KpiCard
          title="Total Orders"
          value={`${stats.totalOrders}`}
          subtitle={`${stats.pendingOrders} awaiting fulfillment`}
          icon={ShoppingBag}
          accent="text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-400"
        />
        <KpiCard
          title="Products"
          value={`${stats.totalProducts}`}
          subtitle={`${stats.lowStockCount} low stock alerts`}
          icon={Boxes}
          accent="text-amber-600 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-400"
        />
        <KpiCard
          title="Customers"
          value={`${stats.totalCustomers}`}
          subtitle="Registered accounts"
          icon={Users}
          accent="text-sky-600 bg-sky-50 dark:bg-sky-950/50 dark:text-sky-400"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 dark:text-zinc-100 mb-5">
            Order Status Breakdown
          </h2>
          <div className="space-y-4">
            {Object.values(OrderStatus).map((status) => {
              const count = stats.statusCounts[status] ?? 0;
              const pct =
                stats.totalOrders > 0
                  ? Math.round((count / stats.totalOrders) * 100)
                  : 0;
              return (
                <div key={status} className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-gray-700 dark:text-zinc-300">
                      {status}
                    </span>
                    <span className="text-gray-500 dark:text-zinc-400">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-gray-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${statusBarColors[status]}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-zinc-100">
              <AlertTriangle
                size={18}
                className="text-amber-500"
                aria-hidden="true"
              />
              Low Stock Alerts (≤ 5)
            </h2>
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Manage all →
            </Link>
          </div>
          {stats.lowStockProducts.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-zinc-400 py-6 text-center">
              All products have healthy inventory levels.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-zinc-800">
              {stats.lowStockProducts.map((product) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between py-3 gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-zinc-100 truncate">
                      {product.title}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-zinc-400">
                      {product.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        product.stock === 0
                          ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                      }`}
                    >
                      {product.stock} left
                    </span>
                    <Link
                      href={`/admin/products/${product.id}/edit`}
                      className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Edit
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900 dark:text-zinc-100">
            Recent Orders
          </h2>
          <Link
            href="/admin/orders"
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            View all orders →
          </Link>
        </div>
        {stats.recentOrders.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-zinc-400 py-6 text-center">
            No orders recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-gray-200 dark:border-zinc-800 text-xs uppercase text-gray-500 dark:text-zinc-400">
                <tr>
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                {stats.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-3 pr-4 font-medium text-gray-900 dark:text-zinc-100">
                      {order.userName}
                    </td>
                    <td className="py-3 pr-4 text-gray-500 dark:text-zinc-400">
                      {new Date(order.createdAtIso).toLocaleDateString()}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-gray-100 dark:bg-zinc-800 px-2.5 py-0.5 text-xs font-semibold text-gray-700 dark:text-zinc-300">
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3 text-right font-semibold text-gray-900 dark:text-zinc-100">
                      {CURRENCY_SYMBOL}
                      {order.totalAmount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-gray-500 dark:text-zinc-400">
          {title}
        </p>
        <p className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-50 tracking-tight">
          {value}
        </p>
        <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">
          {subtitle}
        </p>
      </div>
      <div className={`rounded-xl p-3 shrink-0 ${accent}`}>
        <Icon size={22} aria-hidden />
      </div>
    </div>
  );
}
