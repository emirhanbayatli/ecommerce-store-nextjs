import {
  hasProcessedStripeSession,
  updateStockAction,
  saveOrderToFirestore,
  sendConfirmationEmail,
  OrderStatus as orderStatus,
} from "@/app/actions/admin/postOrderAction";
import { stripe } from "@/utils/stripe";
import { NextRequest } from "next/server";
import Stripe from "stripe";

function escapeHtml(input: string | null | undefined): string {
  if (!input) return "";
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const POST = async (req: NextRequest) => {
  const body = await req.text();

  const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

  if (!STRIPE_WEBHOOK_SECRET) {
    console.warn("STRIPE_WEBHOOK_SECRET is not set");
    return new Response("Internal Server error", { status: 500 });
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    console.warn("Stripe signature is missing");
    return new Response("Bad Request", { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      STRIPE_WEBHOOK_SECRET,
    );
  } catch (err) {
    console.error("Error constructing Stripe event:", err);
    return new Response("Bad Request", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;

      // Idempotency check: prevent duplicate stock decrements & duplicate orders on webhook retries
      if (await hasProcessedStripeSession(session.id)) {
        return new Response("Event already processed", { status: 200 });
      }

      const lineItems = await stripe.checkout.sessions.listLineItems(
        session.id,
      );

      const resolvedProductIds = new Map<string, string>();
      for (const item of lineItems.data) {
        if (item.price?.id && item.quantity) {
          const matchedId = await updateStockAction(
            item.price.id,
            item.quantity,
          );
          if (matchedId) {
            resolvedProductIds.set(item.price.id, matchedId);
          }
        }
      }

      const userId = session.metadata?.userId || "guest";
      const userName = session.customer_details?.name || "Customer";

      try {
        await saveOrderToFirestore({
          stripeSessionId: session.id,
          userName,
          userId,
          items: lineItems.data.map((item) => {
            const priceId = item.price?.id ?? "unknown";
            return {
              productId: resolvedProductIds.get(priceId) ?? item.id,
              name: item.description ?? "Product",
              stripePriceId: priceId,
              quantity: item.quantity ?? 0,
              price:
                item.amount_total !== undefined ? item.amount_total / 100 : 0,
            };
          }),
          totalAmount: (session.amount_total ?? 0) / 100,
          status: orderStatus.Paid,
        });
      } catch (err) {
        console.error("Error saving order to Firestore:", err);
        return new Response("Failed to save order", { status: 500 });
      }

      try {
        if (session.customer_details?.email) {
          const totalAmount = (Number(session.amount_total ?? 0) / 100).toFixed(
            2,
          );

          const htmlTemplate = `
      <div style="font-family: Arial, sans-serif; background-color: #f9f9f9; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          <div style="background-color: #007BFF; color: white; padding: 15px; border-radius: 8px 8px 0 0; text-align: center;">
            <h2 style="margin: 0;">Your Order Has Been Confirmed!</h2>
          </div>
          <div style="padding: 20px;">
            <p>Hello <strong>${escapeHtml(
              session.customer_details?.name ?? "Valued Customer",
            )}</strong>,</p>
            <p>Thank you for your purchase! Here are the details of your order:</p>
            <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
              <thead>
                <tr>
                  <th style="text-align: left; border-bottom: 1px solid #ddd; padding: 8px;">Product</th>
                  <th style="text-align: right; border-bottom: 1px solid #ddd; padding: 8px;">Quantity</th>
                </tr>
              </thead>
              <tbody>
                ${lineItems.data
                  .map(
                    (item) => `
                  <tr>
                    <td style="padding: 8px; border-bottom: 1px solid #eee;">${escapeHtml(item.description)}</td>
                    <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">${Number(item.quantity ?? 0)}</td>
                  </tr>
                `,
                  )
                  .join("")}
              </tbody>
            </table>
            <p style="margin-top: 20px; font-size: 16px;"><strong>Total: $${totalAmount}</strong></p>
            <p>If you have any questions, feel free to reply to this email.</p>
            <p>Best regards,<br>E-Commerce Team</p>
          </div>
          <div style="text-align:center; padding: 15px; font-size: 12px; color: #888;">
            © ${new Date().getFullYear()} E-Commerce. All rights reserved.
          </div>
        </div>
      </div>`;

          await sendConfirmationEmail(
            session.customer_details.email,
            "Order Confirmation - Thank you for your purchase!",
            htmlTemplate,
          );
        }
      } catch (err) {
        console.warn("Error sending confirmation email:", err);
      }

      break;
    }
    case "checkout.session.expired": {
      const expiredSession = event.data.object as Stripe.Checkout.Session;
      console.log("Checkout session expired:", expiredSession.id);
      break;
    }
    default: {
      console.info(`Unhandled Stripe event type ignored: ${event.type}`);
      return new Response("Unhandled event ignored", { status: 200 });
    }
  }

  return new Response("Event received", { status: 200 });
};

export const GET = () => {
  return new Response("Received webhook test request", { status: 200 });
};
