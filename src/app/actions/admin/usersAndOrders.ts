"use server";

import { db } from "@/utils/firebase";
import { requireAdmin } from "@/utils/serverAuth";
import { collection, doc, getDocs, updateDoc } from "firebase/firestore";
import { OrderStatus } from "./postOrderAction";

export interface AdminCustomerRecord {
  id: string;
  uid: string;
  email: string;
  role: string;
  createdAt: string;
}

export interface AdminOrderRecord {
  id: string;
  userId: string;
  userName: string;
  totalAmount: number;
  status: OrderStatus;
  createdAtIso: string;
}

export async function getAdminCustomersAction(): Promise<AdminCustomerRecord[]> {
  await requireAdmin();
  const querySnapshot = await getDocs(collection(db, "users"));
  return querySnapshot.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      uid: String(data.uid ?? docSnap.id),
      email: String(data.email ?? ""),
      role: String(data.role ?? "user"),
      createdAt: String(data.createdAt ?? ""),
    };
  });
}

export async function updateCustomerRoleAction(
  customerId: string,
  newRole: "admin" | "user",
) {
  const admin = await requireAdmin();
  if (customerId === admin.uid && newRole !== "admin") {
    return {
      success: false,
      message: "You cannot remove your own admin role.",
    };
  }

  await updateDoc(doc(db, "users", customerId), { role: newRole });
  return { success: true };
}

export async function getAdminOrdersAction(): Promise<AdminOrderRecord[]> {
  await requireAdmin();
  const snapshot = await getDocs(collection(db, "orders"));
  return snapshot.docs.map((docSnap) => {
    const data = docSnap.data();
    const createdAtDate: Date = data.createdAt?.toDate
      ? data.createdAt.toDate()
      : new Date(data.createdAt ?? Date.now());
    return {
      id: docSnap.id,
      userId: String(data.userId ?? "guest"),
      userName: String(data.userName ?? "Customer"),
      totalAmount: Number(data.totalAmount ?? 0),
      status: (data.status as OrderStatus) ?? OrderStatus.Pending,
      createdAtIso: createdAtDate.toISOString(),
    };
  });
}

export async function updateAdminOrderStatusAction(
  orderId: string,
  newStatus: OrderStatus,
) {
  await requireAdmin();
  if (!Object.values(OrderStatus).includes(newStatus)) {
    throw new Error("Invalid order status");
  }
  await updateDoc(doc(db, "orders", orderId), { status: newStatus });
  return { success: true };
}
