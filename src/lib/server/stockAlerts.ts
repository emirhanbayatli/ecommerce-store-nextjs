import "server-only";
import { Resend } from "resend";
import { getAdminDb } from "./firebaseAdmin";
import { logger } from "@/utils/logger";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function notifyStockAlertsForProduct(
  productId: string,
  productTitle: string,
): Promise<number> {
  const db = getAdminDb();
  const snap = await db
    .collection("stockAlerts")
    .where("productId", "==", productId)
    .get();

  if (snap.empty) {
    return 0;
  }

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const resend = resendKey ? new Resend(resendKey) : null;
  let notified = 0;

  for (const docSnap of snap.docs) {
    const email = String(docSnap.data()?.email ?? "").trim();
    if (!email) {
      await docSnap.ref.delete();
      continue;
    }

    if (resend) {
      try {
        await resend.emails.send({
          from: "Acme <onboarding@resend.dev>",
          to: email,
          subject: `${productTitle} is back in stock!`,
          html: `<p>Good news! <strong>${escapeHtml(productTitle)}</strong> is now back in stock.</p><p><a href="${escapeHtml(baseUrl)}/products/${escapeHtml(productId)}">View product</a></p>`,
        });
        notified += 1;
      } catch (error) {
        logger.warn(
          "stockAlerts",
          `Failed sending back-in-stock email to ${email}`,
          error,
        );
      }
    }

    await docSnap.ref.delete();
  }

  return notified;
}
