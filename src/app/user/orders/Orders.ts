"use server";
import { OrderProps } from "@/types/types";
import { db } from "@/utils/firebase";
import { getSessionUser } from "@/utils/serverAuth";
import { collection, getDocs, query, where } from "firebase/firestore";

export default async function getOrders(): Promise<OrderProps[]> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return [];
  }

  try {
    const ordersQuery = query(
      collection(db, "orders"),
      where("userId", "==", sessionUser.uid),
    );
    const querySnapshot = await getDocs(ordersQuery);

    const data: OrderProps[] = querySnapshot.docs.map((docSnap) => {
      const docData = docSnap.data();

      return {
        id: docSnap.id,
        userName: docData.userName ?? "Customer",
        userId: docData.userId,
        totalAmount: Number(docData.totalAmount ?? 0),
        status: docData.status ?? "Pending",
        createdAt: docData.createdAt?.toDate
          ? docData.createdAt.toDate()
          : new Date(docData.createdAt ?? Date.now()),
      };
    });

    return data;
  } catch (error) {
    console.warn("Error fetching orders:", error);
    return [];
  }
}
