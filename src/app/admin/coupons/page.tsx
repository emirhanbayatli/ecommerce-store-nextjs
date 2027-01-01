"use client";

import { useEffect, useState } from "react";
import { Plus, Ticket } from "lucide-react";
import { toast } from "sonner";
import {
  AdminCouponRecord,
  createPromotionCodeAction,
  listPromotionCodesAction,
  togglePromotionCodeAction,
} from "@/app/actions/admin/coupons";
import { logger } from "@/utils/logger";
import { LoadingSpinner } from "@/app/components/LoadingSpinner";

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<AdminCouponRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "amount">(
    "percent",
  );
  const [value, setValue] = useState("10");
  const [maxRedemptions, setMaxRedemptions] = useState("");
  const [expiresAt, setExpiresAt] = useState("");

  async function refreshCoupons() {
    try {
      const list = await listPromotionCodesAction();
      setCoupons(list);
      setError(null);
    } catch (err) {
      logger.error("AdminCoupons", "Failed loading coupons", err);
      setError("Unable to load Stripe promotion codes. Check STRIPE_SECRET_KEY.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function loadInitialCoupons() {
      try {
        const list = await listPromotionCodesAction();
        if (!cancelled) {
          setCoupons(list);
          setError(null);
        }
      } catch (err) {
        logger.error("AdminCoupons", "Failed loading coupons", err);
        if (!cancelled) {
          setError(
            "Unable to load Stripe promotion codes. Check STRIPE_SECRET_KEY.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    loadInitialCoupons();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    try {
      const result = await createPromotionCodeAction({
        code: code.trim().toUpperCase(),
        discountType,
        value: Number(value),
        maxRedemptions: maxRedemptions ? Number(maxRedemptions) : undefined,
        expiresAt: expiresAt || undefined,
      });
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      setCode("");
      setValue("10");
      setMaxRedemptions("");
      setExpiresAt("");
      await refreshCoupons();
    } finally {
      setCreating(false);
    }
  }

  async function handleToggle(coupon: AdminCouponRecord) {
    const result = await togglePromotionCodeAction(coupon.id, !coupon.active);
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    setCoupons((prev) =>
      prev.map((c) => (c.id === coupon.id ? { ...c, active: !coupon.active } : c)),
    );
    toast.success(result.message);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-50">
          Coupons &amp; Promo Codes
        </h1>
        <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
          Create and manage Stripe promotion codes usable during checkout
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm space-y-4"
      >
        <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-zinc-100">
          <Ticket
            size={18}
            className="text-indigo-600 dark:text-indigo-400"
            aria-hidden="true"
          />
          Create New Promo Code
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <input
            type="text"
            required
            placeholder="SAVE20"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            aria-label="Coupon code"
            className="rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3 py-2 text-sm uppercase text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <select
            value={discountType}
            onChange={(e) =>
              setDiscountType(e.target.value as "percent" | "amount")
            }
            aria-label="Discount type"
            className="rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="percent">Percentage (%)</option>
            <option value="amount">Fixed Amount ($)</option>
          </select>
          <input
            type="number"
            min="1"
            step="0.01"
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Discount value"
            aria-label="Discount value"
            className="rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <input
            type="number"
            min="1"
            value={maxRedemptions}
            onChange={(e) => setMaxRedemptions(e.target.value)}
            placeholder="Max uses (optional)"
            aria-label="Max redemptions"
            className="rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <input
            type="date"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            aria-label="Expiration date"
            className="rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 px-5 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            <Plus size={16} aria-hidden="true" />
            {creating ? "Creating..." : "Create Promo Code"}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-6 text-sm text-amber-800 dark:text-amber-300">
          {error}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 dark:bg-zinc-950 border-b border-gray-200 dark:border-zinc-800 text-left">
              <tr>
                <th className="p-4 font-semibold text-gray-900 dark:text-zinc-100">
                  Code
                </th>
                <th className="p-4 font-semibold text-gray-900 dark:text-zinc-100">
                  Discount
                </th>
                <th className="p-4 font-semibold text-gray-900 dark:text-zinc-100">
                  Usage
                </th>
                <th className="p-4 font-semibold text-gray-900 dark:text-zinc-100">
                  Expires
                </th>
                <th className="p-4 font-semibold text-gray-900 dark:text-zinc-100">
                  Status
                </th>
                <th className="p-4 font-semibold text-right text-gray-900 dark:text-zinc-100">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
              {coupons.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="p-8 text-center text-gray-500 dark:text-zinc-400"
                  >
                    No promotion codes created yet.
                  </td>
                </tr>
              ) : (
                coupons.map((coupon) => (
                  <tr key={coupon.id}>
                    <td className="p-4 font-mono font-bold text-gray-900 dark:text-zinc-100">
                      {coupon.code}
                    </td>
                    <td className="p-4 text-gray-700 dark:text-zinc-300">
                      {coupon.percentOff !== null
                        ? `${coupon.percentOff}% off`
                        : coupon.amountOff !== null
                          ? `$${coupon.amountOff.toFixed(2)} off`
                          : "—"}
                    </td>
                    <td className="p-4 text-gray-600 dark:text-zinc-400">
                      {coupon.timesRedeemed}
                      {coupon.maxRedemptions ? ` / ${coupon.maxRedemptions}` : ""}
                    </td>
                    <td className="p-4 text-gray-600 dark:text-zinc-400">
                      {coupon.expiresAtIso
                        ? new Date(coupon.expiresAtIso).toLocaleDateString()
                        : "Never"}
                    </td>
                    <td className="p-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          coupon.active
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-gray-200 text-gray-700 dark:bg-zinc-800 dark:text-zinc-400"
                        }`}
                      >
                        {coupon.active ? "Active" : "Paused"}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggle(coupon)}
                        className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        {coupon.active ? "Pause" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
