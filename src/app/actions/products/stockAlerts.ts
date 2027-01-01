"use server";

import { z } from "zod";
import { getAdminDb } from "@/lib/server/firebaseAdmin";
import { checkRateLimit } from "@/lib/server/rateLimit";
import { logger } from "@/utils/logger";

const stockAlertSchema = z.object({
  productId: z.string().trim().min(1, "Invalid product."),
  email: z.string().trim().email("Please enter a valid email address."),
});

export async function subscribeStockAlertAction(
  productId: string,
  email: string,
): Promise<{ success: boolean; message: string }> {
  const parsed = stockAlertSchema.safeParse({ productId, email });
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid request.",
    };
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const rate = checkRateLimit(`stockAlert:${normalizedEmail}`, 5, 60 * 1000);
  if (!rate.allowed) {
    return {
      success: false,
      message: `Please wait ${rate.retryAfterSeconds}s before trying again.`,
    };
  }

  try {
    const db = getAdminDb();
    const productSnap = await db
      .collection("products")
      .doc(parsed.data.productId)
      .get();
    if (!productSnap.exists) {
      return { success: false, message: "Product not found." };
    }

    const docId = `${parsed.data.productId}_${normalizedEmail.replace(/[^a-z0-9@._-]/g, "")}`;
    await db.collection("stockAlerts").doc(docId).set({
      productId: parsed.data.productId,
      email: normalizedEmail,
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: "We will email you when this product is back in stock.",
    };
  } catch (error) {
    logger.error("stockAlerts", "Failed saving stock alert subscription", error);
    return {
      success: false,
      message: "Unable to subscribe right now. Please try again.",
    };
  }
}
