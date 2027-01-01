import { redirect } from "next/navigation";
import { stripe } from "@/utils/stripe";
import Link from "next/link";
import { CURRENCY } from "@/utils/uiUtils";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { getSessionUser } from "@/utils/serverAuth";
import { ClearCartOnSuccess } from "../components/ClearCartOnSuccess";

interface SuccessProps {
  searchParams: Promise<{
    session_id?: string;
  }>;
}

export default async function Success({ searchParams }: SuccessProps) {
  const { session_id } = await searchParams;

  if (!session_id || !session_id.startsWith("cs_")) {
    return redirect("/");
  }

  let session;
  try {
    session = await stripe.checkout.sessions.retrieve(session_id, {
      expand: ["line_items", "payment_intent"],
    });
  } catch {
    return redirect("/");
  }

  const status = session.status;
  if (status === "open") {
    return redirect("/");
  }

  const sessionUser = await getSessionUser();
  const orderUserId = session.metadata?.userId;
  const canViewCustomerPii =
    !orderUserId ||
    orderUserId === "guest" ||
    (sessionUser !== null && sessionUser.uid === orderUserId);

  const customerEmail = canViewCustomerPii
    ? session.customer_details?.email
    : undefined;
  const customerName = canViewCustomerPii
    ? session.customer_details?.name
    : undefined;

  if (status === "complete") {
    return (
      <div className="flex min-h-[85vh] items-center justify-center bg-gray-50 dark:bg-zinc-950 p-4">
        <ClearCartOnSuccess />
        <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 text-center shadow-lg sm:p-8 lg:p-10 animate-modal-in">
          <svg
            className="mx-auto h-20 w-20 text-emerald-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 dark:text-zinc-50 sm:text-4xl">
            Thank you for your order!
          </h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 dark:text-zinc-400 sm:text-lg">
            {customerEmail ? (
              <>
                A confirmation email will be sent to{" "}
                <span className="font-semibold text-gray-900 dark:text-zinc-100">
                  {customerEmail}
                </span>
                .
              </>
            ) : (
              "Your order confirmation email is on its way."
            )}
          </p>
          <p className="mt-2 text-xs font-mono text-gray-500 dark:text-zinc-400 break-all">
            Order #:{" "}
            {typeof session.payment_intent === "string"
              ? session.payment_intent
              : session.payment_intent?.id}
          </p>
          <div className="mt-8 border-t border-gray-200 dark:border-zinc-800 pt-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-zinc-100">
              Order Summary
            </h2>
            <div className="mt-4 text-left text-gray-700 dark:text-zinc-300 space-y-1.5 text-sm sm:text-base">
              {customerName && (
                <p>
                  <strong>Customer:</strong> {customerName}
                </p>
              )}
              {customerEmail && (
                <p>
                  <strong>Email:</strong> {customerEmail}
                </p>
              )}
              <p>
                <strong>Total:</strong>{" "}
                {new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency: session.currency ?? CURRENCY,
                }).format((session.amount_total ?? 0) / 100)}
              </p>
            </div>
          </div>
          <p className="mt-8 text-sm text-gray-500 dark:text-zinc-400">
            If you have any questions, please email{" "}
            <Link
              href="mailto:orders@ecommerce.com"
              className="text-indigo-600 dark:text-indigo-400 underline"
            >
              orders@ecommerce.com
            </Link>
            .
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/user/orders"
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-gray-300 dark:border-zinc-700 px-6 py-3 text-sm font-semibold text-gray-700 dark:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
            >
              View My Orders
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <LoadingSpinner />
    </div>
  );
}
