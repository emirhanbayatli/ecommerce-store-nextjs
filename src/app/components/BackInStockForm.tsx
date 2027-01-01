"use client";

import { useState } from "react";
import { BellRing } from "lucide-react";
import { toast } from "sonner";
import { subscribeStockAlertAction } from "@/app/actions/products/stockAlerts";
import { useAuthContext } from "../AuthContextProvider";
import { useLocaleContext } from "../LocaleContextProvider";

export function BackInStockForm({ productId }: { productId: string }) {
  const { user } = useAuthContext();
  const { t } = useLocaleContext();
  const [email, setEmail] = useState(user?.email ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const result = await subscribeStockAlertAction(productId, email);
      if (result.success) {
        setSubscribed(true);
        toast.success(t("stockAlert.success"));
      } else {
        toast.error(result.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-2.5">
      <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
        <BellRing size={16} aria-hidden="true" />
        <span>{t("stockAlert.title")}</span>
      </div>
      {subscribed ? (
        <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
          {t("stockAlert.success")}
        </p>
      ) : (
        <>
          <p className="text-xs text-amber-800/80 dark:text-amber-300/80">
            {t("stockAlert.subtitle")}
          </p>
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              aria-label="Email for restock notification"
              className="flex-1 min-w-0 rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-zinc-950 px-3 py-1.5 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-amber-600 hover:bg-amber-700 disabled:bg-gray-400 px-3.5 py-1.5 text-xs font-semibold text-white shrink-0 cursor-pointer"
            >
              {t("stockAlert.button")}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
