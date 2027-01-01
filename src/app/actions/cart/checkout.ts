"use server";

import { stripe } from "@/utils/stripe";
import { getSessionUser } from "@/utils/serverAuth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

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
    } catch {
      // Fall through to default localhost URL
    }
  }

  return "http://localhost:3000";
}

export async function checkout(formData: FormData) {
  const productsStr = formData.get("cartProducts");
  if (typeof productsStr !== "string" || !productsStr) {
    throw new Error("Cart is empty");
  }

  const sessionUser = await getSessionUser();
  const userId = sessionUser?.uid ?? "guest";

  const products = JSON.parse(productsStr) as {
    id: string;
    stripePriceId?: string;
    quantity: number;
  }[];

  if (!Array.isArray(products) || products.length === 0) {
    throw new Error("No valid products in cart");
  }

  const baseUrl = resolveSafeBaseUrl((await headers()).get("origin"));

  let redirectUrl: string | null = null;
  try {
    const line_items = products.map((p) => {
      if (!p.stripePriceId) {
        throw new Error(`Product ${p.id} is missing a Stripe Price ID`);
      }
      const qty = Math.max(1, Math.floor(Number(p.quantity) || 1));
      return {
        price: p.stripePriceId,
        quantity: qty,
      };
    });

    const session = await stripe.checkout.sessions.create({
      line_items,
      mode: "payment",
      success_url: `${baseUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/cart?canceled=true`,
      metadata: {
        userId,
        products: JSON.stringify(products.map((p) => p.id)),
      },
    });

    redirectUrl = session.url;
  } catch (err) {
    console.error("Error creating checkout session", err);
    throw err;
  }

  if (redirectUrl) {
    redirect(redirectUrl);
  } else {
    throw new Error("Session URL is null");
  }
}
