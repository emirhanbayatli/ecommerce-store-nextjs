"use server";

import {
  OrderItem,
  OrderProps,
  OrderStatus,
  ShippingAddress,
} from "@/types/types";
import { getAdminDb } from "@/lib/server/firebaseAdmin";
import { getSessionUser } from "@/utils/serverAuth";
import { UserRoles } from "@/utils/firebase";
import { logger } from "@/utils/logger";

export interface UserOrderDetail {
  id: string;
  userId: string;
  userName: string;
  customerEmail: string | null;
  totalAmount: number;
  status: OrderStatus;
  createdAtIso: string;
  items: OrderItem[];
  shippingAddress: ShippingAddress | null;
}

export default async function getOrders(): Promise<OrderProps[]> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return [];
  }

  try {
    const snapshot = await getAdminDb()
      .collection("orders")
      .where("userId", "==", sessionUser.uid)
      .get();

    return snapshot.docs
      .map((docSnap) => {
        const docData = docSnap.data();
        const createdAtValue = docData.createdAt;
        const createdAt =
          createdAtValue && typeof createdAtValue.toDate === "function"
            ? createdAtValue.toDate()
            : new Date(createdAtValue ?? Date.now());

        return {
          id: docSnap.id,
          userName: String(docData.userName ?? "Customer"),
          userId: String(docData.userId ?? ""),
          totalAmount: Number(docData.totalAmount ?? 0),
          status: String(docData.status ?? "Pending"),
          createdAt,
        };
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    logger.warn("user/orders", "Error fetching orders for user", error);
    return [];
  }
}

export async function getUserOrderByIdAction(
  orderId: string,
): Promise<UserOrderDetail | null> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || !orderId) {
    return null;
  }

  try {
    const docSnap = await getAdminDb().collection("orders").doc(orderId).get();
    if (!docSnap.exists) {
      return null;
    }

    const docData = docSnap.data() ?? {};
    const ownerId = String(docData.userId ?? "");
    const isAdmin =
      sessionUser.role === UserRoles.ADMIN ||
      sessionUser.role === UserRoles.SUPER_ADMIN;

    if (ownerId !== sessionUser.uid && !isAdmin) {
      return null;
    }

    const createdAtValue = docData.createdAt;
    const createdAtDate: Date =
      createdAtValue && typeof createdAtValue.toDate === "function"
        ? createdAtValue.toDate()
        : new Date(createdAtValue ?? Date.now());

    const rawItems = Array.isArray(docData.items) ? docData.items : [];
    const items: OrderItem[] = rawItems.map((item: Record<string, unknown>) => ({
      productId: String(item.productId ?? ""),
      name: String(item.name ?? "Product"),
      stripePriceId: String(item.stripePriceId ?? ""),
      quantity: Number(item.quantity ?? 0),
      price: Number(item.price ?? 0),
    }));

    const addr =
      docData.shippingAddress && typeof docData.shippingAddress === "object"
        ? (docData.shippingAddress as Record<string, unknown>)
        : null;

    const shippingAddress: ShippingAddress | null = addr
      ? {
          line1: typeof addr.line1 === "string" ? addr.line1 : null,
          line2: typeof addr.line2 === "string" ? addr.line2 : null,
          city: typeof addr.city === "string" ? addr.city : null,
          state: typeof addr.state === "string" ? addr.state : null,
          postalCode:
            typeof addr.postalCode === "string" ? addr.postalCode : null,
          country: typeof addr.country === "string" ? addr.country : null,
        }
      : null;

    const status = Object.values(OrderStatus).includes(
      docData.status as OrderStatus,
    )
      ? (docData.status as OrderStatus)
      : OrderStatus.Pending;

    return {
      id: docSnap.id,
      userId: ownerId,
      userName: String(docData.userName ?? "Customer"),
      customerEmail:
        typeof docData.customerEmail === "string"
          ? docData.customerEmail
          : null,
      totalAmount: Number(docData.totalAmount ?? 0),
      status,
      createdAtIso: createdAtDate.toISOString(),
      items,
      shippingAddress,
    };
  } catch (error) {
    logger.warn("user/orders", `Error fetching order ${orderId}`, error);
    return null;
  }
}
