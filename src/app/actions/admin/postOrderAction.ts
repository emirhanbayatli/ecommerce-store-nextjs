import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import Stripe from "stripe";
import { Resend } from "resend";
import {
  AvailabilityStatus,
  OrderItem,
  OrderStatus,
  ShippingAddress,
} from "@/types/types";
import { getAdminDb } from "@/lib/server/firebaseAdmin";
import { logger } from "@/utils/logger";

export { OrderStatus };
export type { OrderItem, ShippingAddress };

interface MetadataItem {
  productId: string;
  quantity: number;
}

function parseMetadataItems(raw: string | undefined): MetadataItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is MetadataItem =>
        Boolean(item) &&
        typeof item.productId === "string" &&
        item.productId.trim().length > 0 &&
        Number.isFinite(Number(item.quantity)) &&
        Number(item.quantity) > 0,
    );
  } catch (error) {
    logger.warn(
      "postOrderAction",
      "Failed to parse checkout session metadata items",
      error,
    );
    return [];
  }
}

function extractShippingAddress(
  session: Stripe.Checkout.Session,
): ShippingAddress | null {
  const addr =
    session.collected_information?.shipping_details?.address ??
    session.customer_details?.address;
  if (!addr) {
    return null;
  }
  return {
    line1: addr.line1 ?? null,
    line2: addr.line2 ?? null,
    city: addr.city ?? null,
    state: addr.state ?? null,
    postalCode: addr.postal_code ?? null,
    country: addr.country ?? null,
  };
}

export async function processCompletedCheckoutSession(
  session: Stripe.Checkout.Session,
  lineItems: Stripe.LineItem[],
): Promise<{ alreadyProcessed: boolean; orderId: string }> {
  const db = getAdminDb();
  const orderRef = db.collection("orders").doc(session.id);
  const metadataItems = parseMetadataItems(session.metadata?.items);

  return db.runTransaction(async (tx) => {
    const existingOrder = await tx.get(orderRef);
    if (existingOrder.exists) {
      return { alreadyProcessed: true, orderId: orderRef.id };
    }

    const stockTargets: Array<{
      ref: FirebaseFirestore.DocumentReference;
      snap: FirebaseFirestore.DocumentSnapshot;
      quantity: number;
    }> = [];

    for (const target of metadataItems) {
      const ref = db.collection("products").doc(target.productId);
      const snap = await tx.get(ref);
      if (snap.exists) {
        stockTargets.push({ ref, snap, quantity: target.quantity });
      }
    }

    for (const { ref, snap, quantity } of stockTargets) {
      const currentStock = Number(snap.data()?.stock ?? 0);
      const nextStock = Math.max(0, currentStock - quantity);
      const updates: Record<string, unknown> = { stock: nextStock };
      if (nextStock === 0) {
        updates.availabilityStatus = AvailabilityStatus.OUT_OF_STOCK;
      }
      tx.update(ref, updates);
    }

    const items: OrderItem[] = lineItems.map((item, idx) => ({
      productId: metadataItems[idx]?.productId ?? item.id,
      name: item.description ?? "Product",
      stripePriceId: item.price?.id ?? "unknown",
      quantity: item.quantity ?? 0,
      price: item.amount_total !== undefined ? item.amount_total / 100 : 0,
    }));

    tx.set(orderRef, {
      stripeSessionId: session.id,
      userName: session.customer_details?.name || "Customer",
      userId: session.metadata?.userId || "guest",
      customerEmail: session.customer_details?.email ?? null,
      shippingAddress: extractShippingAddress(session),
      items,
      totalAmount: (session.amount_total ?? 0) / 100,
      status: OrderStatus.Paid,
      createdAt: Timestamp.now(),
    });

    return { alreadyProcessed: false, orderId: orderRef.id };
  });
}

export async function sendConfirmationEmail(
  to: string,
  subject: string,
  html: string,
) {
  if (!process.env.RESEND_API_KEY) {
    return { success: false, error: "RESEND_API_KEY is not configured" };
  }
  const resend = new Resend(process.env.RESEND_API_KEY);

  try {
    const { data, error } = await resend.emails.send({
      from: "Acme <onboarding@resend.dev>",
      to,
      subject,
      html,
    });

    if (error) {
      return { success: false, error };
    }

    return { success: true, data };
  } catch (err) {
    logger.warn("postOrderAction", "Error sending confirmation email", err);
    return { success: false, error: err };
  }
}
