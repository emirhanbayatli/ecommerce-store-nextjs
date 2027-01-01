"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AvailabilityStatus } from "@/types/types";
import { getAdminDb } from "@/lib/server/firebaseAdmin";
import { checkRateLimit } from "@/lib/server/rateLimit";
import { stripe } from "@/utils/stripe";
import { getSessionUser } from "@/utils/serverAuth";
import { CURRENCY } from "@/utils/uiUtils";
import { logger } from "@/utils/logger";

export interface CheckoutActionState {
  error?: string;
  requiresAuth?: boolean;
}

const ALLOWED_SHIPPING_COUNTRIES = [
  "US",
  "CA",
  "GB",
  "DE",
  "FR",
  "TR",
  "NL",
  "AU",
] as const;

function resolveSafeBaseUrl(originHeader: string | null): string {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, "");
  }

  if (originHeader) {
    try {
      const parsed = new URL(originHeader);
      if (
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        (parsed.hostname === "localhost" ||
          parsed.hostname === "127.0.0.1" ||
          parsed.hostname.endsWith(".vercel.app"))
      ) {
        return parsed.origin;
      }
    } catch (error) {
      logger.warn(
        "checkout",
        `Ignoring invalid Origin header value: ${originHeader}`,
        error,
      );
    }
  }

  return "http://localhost:3000";
}

export async function checkout(
  prevState: CheckoutActionState,
  formData: FormData,
): Promise<CheckoutActionState> {
  void prevState;
  const productsStr = formData.get("cartProducts");
  if (typeof productsStr !== "string" || !productsStr) {
    return { error: "Your cart is empty." };
  }

  const headerStore = await headers();
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return {
      error: "Please sign in to complete your purchase.",
      requiresAuth: true,
    };
  }
  const userId = sessionUser.uid;
  const ip =
    headerStore.get("x-forwarded-for")?.split(",")[0].trim() ??
    headerStore.get("x-real-ip") ??
    "unknown";

  const rate = checkRateLimit(`checkout:${userId}:${ip}`, 10, 60 * 1000);
  if (!rate.allowed) {
    return {
      error: `Too many checkout attempts. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
    };
  }

  let products: Array<{ id: string; quantity: number }>;
  try {
    const parsed = JSON.parse(productsStr);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return { error: "Your cart has no valid products." };
    }
    products = parsed;
  } catch (error) {
    logger.warn("checkout", "Failed to parse cartProducts payload", error);
    return { error: "Invalid cart data. Please refresh and try again." };
  }

  const baseUrl = resolveSafeBaseUrl(headerStore.get("origin"));
  const db = getAdminDb();

  let redirectUrl: string | null = null;
  try {
    const line_items: { price: string; quantity: number }[] = [];
    const verifiedItems: { productId: string; quantity: number }[] = [];

    for (const item of products) {
      if (!item || typeof item.id !== "string" || !item.id.trim()) {
        return { error: "Cart contains an invalid product reference." };
      }

      const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
      const snap = await db.collection("products").doc(item.id).get();

      if (!snap.exists) {
        return {
          error: "One of the items in your cart is no longer available.",
        };
      }

      const liveProduct = (snap.data() ?? {}) as Record<string, unknown>;
      const title = String(liveProduct.title ?? "Product");
      const availableStock = Number(liveProduct.stock ?? 0);
      const minOrderQty = Math.max(
        1,
        Number(liveProduct.minimumOrderQuantity ?? 1),
      );

      if (
        availableStock <= 0 ||
        liveProduct.availabilityStatus === AvailabilityStatus.OUT_OF_STOCK
      ) {
        return { error: `${title} is currently out of stock.` };
      }

      if (qty > availableStock) {
        return {
          error: `Only ${availableStock} units of ${title} are available.`,
        };
      }

      if (qty < minOrderQty) {
        return {
          error: `Minimum order quantity for ${title} is ${minOrderQty}.`,
        };
      }

      const activeStripePriceId =
        typeof liveProduct.stripePriceId === "string"
          ? liveProduct.stripePriceId.trim()
          : "";

      if (!activeStripePriceId) {
        return {
          error: `${title} is not configured for checkout yet.`,
        };
      }

      line_items.push({
        price: activeStripePriceId,
        quantity: qty,
      });
      verifiedItems.push({
        productId: snap.id,
        quantity: qty,
      });
    }

    const session = await stripe.checkout.sessions.create({
      line_items,
      mode: "payment",
      allow_promotion_codes: true,
      customer_email: sessionUser?.email ?? undefined,
      shipping_address_collection: {
        allowed_countries: [...ALLOWED_SHIPPING_COUNTRIES],
      },
      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            fixed_amount: { amount: 0, currency: CURRENCY },
            display_name: "Standard Shipping",
            delivery_estimate: {
              minimum: { unit: "business_day", value: 5 },
              maximum: { unit: "business_day", value: 7 },
            },
          },
        },
        {
          shipping_rate_data: {
            type: "fixed_amount",
            fixed_amount: { amount: 1500, currency: CURRENCY },
            display_name: "Express Shipping",
            delivery_estimate: {
              minimum: { unit: "business_day", value: 1 },
              maximum: { unit: "business_day", value: 2 },
            },
          },
        },
      ],
      success_url: `${baseUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/cart?canceled=true`,
      metadata: {
        userId,
        items: JSON.stringify(verifiedItems),
      },
    });

    redirectUrl = session.url;
  } catch (err) {
    logger.error("checkout", "Error creating Stripe checkout session", err);
    return {
      error: "Unable to start checkout right now. Please try again shortly.",
    };
  }

  if (redirectUrl) {
    redirect(redirectUrl);
  }

  return { error: "Checkout session did not return a payment URL." };
}
