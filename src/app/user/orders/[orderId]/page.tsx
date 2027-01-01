"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  MapPin,
  Package,
  Printer,
  Truck,
  XCircle,
} from "lucide-react";
import { OrderStatus } from "@/types/types";
import { CURRENCY_SYMBOL } from "@/utils/uiUtils";
import { logger } from "@/utils/logger";
import { useLocaleContext } from "@/app/LocaleContextProvider";
import { LoadingSpinner } from "@/app/components/LoadingSpinner";
import { getUserOrderByIdAction, UserOrderDetail } from "../Orders";

const TIMELINE_STEPS = [
  { status: OrderStatus.Pending, label: "Order Placed", icon: Package },
  { status: OrderStatus.Paid, label: "Payment Confirmed", icon: CheckCircle2 },
  { status: OrderStatus.Shipped, label: "Shipped", icon: Truck },
  { status: OrderStatus.Delivered, label: "Delivered", icon: CheckCircle2 },
];

function getStepIndex(status: OrderStatus): number {
  switch (status) {
    case OrderStatus.Pending:
      return 0;
    case OrderStatus.Paid:
      return 1;
    case OrderStatus.Shipped:
      return 2;
    case OrderStatus.Delivered:
      return 3;
    default:
      return -1;
  }
}

export default function OrderDetailPage() {
  const params = useParams<{ orderId: string }>();
  const orderId = params?.orderId ?? "";
  const { t } = useLocaleContext();

  const [state, setState] = useState<{
    id: string;
    order: UserOrderDetail | null;
  } | null>(null);

  useEffect(() => {
    if (!orderId) {
      return;
    }

    let cancelled = false;
    async function loadOrder() {
      try {
        const result = await getUserOrderByIdAction(orderId);
        if (!cancelled) {
          setState({ id: orderId, order: result });
        }
      } catch (error) {
        logger.error("OrderDetailPage", "Failed loading order detail", error);
        if (!cancelled) {
          setState({ id: orderId, order: null });
        }
      }
    }
    loadOrder();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const loading = !state || state.id !== orderId;
  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <LoadingSpinner />
      </div>
    );
  }

  const order = state.order;
  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-xl font-bold text-gray-900 dark:text-zinc-100">
          {t("order.notFound")}
        </h1>
        <Link
          href="/user/orders"
          className="inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          {t("order.backToOrders")}
        </Link>
      </div>
    );
  }

  const stepIndex = getStepIndex(order.status);
  const isCanceled = order.status === OrderStatus.Canceled;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link
          href="/user/orders"
          className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          {t("order.backToOrders")}
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer"
        >
          <Printer size={16} aria-hidden="true" />
          {t("order.printInvoice")}
        </button>
      </div>

      <div className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 dark:border-zinc-800 pb-5">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-50">
              {t("order.detailTitle")}
            </h1>
            <p className="text-xs font-mono text-gray-500 dark:text-zinc-400 mt-1 break-all">
              {order.id}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <span className="inline-flex rounded-full bg-indigo-50 dark:bg-indigo-950/60 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              {order.status}
            </span>
            <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
              {new Date(order.createdAtIso).toLocaleString()}
            </p>
          </div>
        </div>

        {isCanceled ? (
          <div className="flex items-center gap-3 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-4 text-sm font-medium text-rose-700 dark:text-rose-300">
            <XCircle size={20} aria-hidden="true" />
            <span>This order has been canceled.</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {TIMELINE_STEPS.map((step, idx) => {
              const reached = idx <= stepIndex;
              const StepIcon = step.icon;
              return (
                <div
                  key={step.status}
                  className={`flex flex-col items-center text-center rounded-xl border p-3.5 ${
                    reached
                      ? "border-indigo-300 dark:border-indigo-700 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300"
                      : "border-gray-200 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-950/30 text-gray-400 dark:text-zinc-500"
                  }`}
                >
                  <StepIcon size={20} aria-hidden="true" />
                  <span className="mt-2 text-xs font-semibold">
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          <div className="md:col-span-2 space-y-3">
            <h2 className="text-base font-bold text-gray-900 dark:text-zinc-100">
              {t("order.items")}
            </h2>
            <ul className="divide-y divide-gray-200 dark:divide-zinc-800 rounded-xl border border-gray-200 dark:border-zinc-800">
              {order.items.map((item, idx) => (
                <li
                  key={`${item.productId}-${idx}`}
                  className="flex items-center justify-between gap-4 p-4 text-sm"
                >
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-zinc-100">
                      {item.name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-zinc-400">
                      Qty: {item.quantity}
                    </p>
                  </div>
                  <p className="font-bold text-gray-900 dark:text-zinc-100 shrink-0">
                    {CURRENCY_SYMBOL}
                    {item.price.toFixed(2)}
                  </p>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-gray-200 dark:border-zinc-800 pt-4 text-lg font-bold text-gray-900 dark:text-zinc-50">
              <span>{t("order.total")}</span>
              <span>
                {CURRENCY_SYMBOL}
                {order.totalAmount.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-zinc-100">
              <MapPin
                size={17}
                className="text-indigo-600 dark:text-indigo-400"
                aria-hidden="true"
              />
              {t("order.shippingAddress")}
            </h2>
            <div className="rounded-xl border border-gray-200 dark:border-zinc-800 bg-gray-50/70 dark:bg-zinc-950/40 p-4 text-sm text-gray-700 dark:text-zinc-300 space-y-1">
              <p className="font-semibold text-gray-900 dark:text-zinc-100">
                {order.userName}
              </p>
              {order.customerEmail && (
                <p className="text-xs text-gray-500 dark:text-zinc-400">
                  {order.customerEmail}
                </p>
              )}
              {order.shippingAddress ? (
                <>
                  {order.shippingAddress.line1 && (
                    <p>{order.shippingAddress.line1}</p>
                  )}
                  {order.shippingAddress.line2 && (
                    <p>{order.shippingAddress.line2}</p>
                  )}
                  <p>
                    {[
                      order.shippingAddress.city,
                      order.shippingAddress.state,
                      order.shippingAddress.postalCode,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  {order.shippingAddress.country && (
                    <p className="font-medium">{order.shippingAddress.country}</p>
                  )}
                </>
              ) : (
                <p className="text-xs text-gray-500 dark:text-zinc-400">
                  No shipping address recorded.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
