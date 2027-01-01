"use server";

import { OrderProps } from "@/types/types";
import { getAdminDb } from "@/lib/server/firebaseAdmin";
import { getSessionUser } from "@/utils/serverAuth";
import { logger } from "@/utils/logger";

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
