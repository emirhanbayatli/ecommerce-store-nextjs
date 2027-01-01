import { AvailabilityStatus } from "@/types/types";
import {
  doc,
  updateDoc,
  collection,
  addDoc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
  Timestamp,
} from "firebase/firestore";
import { db } from "../../../utils/firebase";
import { Resend } from "resend";

export interface OrderItem {
  productId: string;
  name: string;
  stripePriceId: string;
  quantity: number;
  price: number;
}

export enum OrderStatus {
  Pending = "Pending",
  Paid = "Paid",
  Shipped = "Shipped",
  Delivered = "Delivered",
  Canceled = "Canceled",
}

export interface OrderData {
  stripeSessionId?: string;
  userName: string;
  userId: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
}

export async function hasProcessedStripeSession(
  sessionId: string,
): Promise<boolean> {
  if (!sessionId) return false;
  const existingSnap = await getDoc(doc(db, "orders", sessionId));
  return existingSnap.exists();
}

export async function updateStockAction(
  stripePriceId: string,
  productsQuantity: number,
): Promise<string | null> {
  if (!stripePriceId || productsQuantity <= 0) {
    return null;
  }

  try {
    const q = query(
      collection(db, "products"),
      where("stripePriceId", "==", stripePriceId),
    );
    const snapshot = await getDocs(q);
    let matchedProductId: string | null = null;

    for (const productDoc of snapshot.docs) {
      matchedProductId = productDoc.id;
      const currentStock = Number(productDoc.data()?.stock ?? 0);
      const nextStock = Math.max(0, currentStock - productsQuantity);
      const updates: Record<string, unknown> = { stock: nextStock };
      if (nextStock === 0) {
        updates.availabilityStatus = AvailabilityStatus.OUT_OF_STOCK;
      }
      await updateDoc(doc(db, "products", productDoc.id), updates);
    }

    return matchedProductId;
  } catch (error) {
    console.warn(error, "Firebase stock update action failed");
    return null;
  }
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
    console.warn("Error sending email:", err);
    return { success: false, error: err };
  }
}

export async function saveOrderToFirestore(order: OrderData): Promise<string> {
  const payload = {
    ...order,
    createdAt: Timestamp.now(),
  };

  if (order.stripeSessionId) {
    const orderRef = doc(db, "orders", order.stripeSessionId);
    await setDoc(orderRef, payload);
    return orderRef.id;
  }

  const docRef = await addDoc(collection(db, "orders"), payload);
  return docRef.id;
}
