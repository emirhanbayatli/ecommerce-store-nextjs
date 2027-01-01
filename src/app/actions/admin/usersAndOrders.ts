"use server";

import {
  getAdminAuth,
  getAdminDb,
  hasServiceAccountCredentials,
} from "@/lib/server/firebaseAdmin";
import { requireAdmin } from "@/utils/serverAuth";
import { UserRoles } from "@/utils/firebase";
import { logger } from "@/utils/logger";
import { OrderStatus } from "@/types/types";

export interface AdminCustomerRecord {
  id: string;
  uid: string;
  email: string;
  fullName: string;
  phone: string;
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

export async function getAdminCustomersAction(): Promise<
  AdminCustomerRecord[]
> {
  await requireAdmin();
  const querySnapshot = await getAdminDb().collection("users").get();
  return querySnapshot.docs.map((docSnap) => {
    const data = docSnap.data();
    const combinedName = [data.firstName, data.lastName]
      .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
      .join(" ")
      .trim();
    const fullName =
      typeof data.fullName === "string" && data.fullName.trim()
        ? data.fullName.trim()
        : combinedName;
    return {
      id: docSnap.id,
      uid: String(data.uid ?? docSnap.id),
      email: String(data.email ?? ""),
      fullName,
      phone: typeof data.phone === "string" ? data.phone : "",
      role: String(data.role ?? UserRoles.USER),
      createdAt: String(data.createdAt ?? ""),
    };
  });
}

export async function updateCustomerRoleAction(
  customerId: string,
  newRole: "admin" | "user",
) {
  const admin = await requireAdmin();
  if (customerId === admin.uid && newRole !== UserRoles.ADMIN) {
    return {
      success: false,
      message: "You cannot remove your own admin role.",
    };
  }

  const userRef = getAdminDb().collection("users").doc(customerId);
  const targetSnap = await userRef.get();
  if (!targetSnap.exists) {
    return {
      success: false,
      message: "Customer record not found.",
    };
  }

  const currentRole = String(targetSnap.data()?.role ?? UserRoles.USER);
  if (currentRole === UserRoles.SUPER_ADMIN) {
    return {
      success: false,
      message: "Super admin role cannot be modified.",
    };
  }

  await userRef.update({ role: newRole });

  if (hasServiceAccountCredentials()) {
    try {
      await getAdminAuth().setCustomUserClaims(customerId, { role: newRole });
    } catch (error) {
      logger.warn(
        "usersAndOrders",
        `Updated Firestore role for ${customerId} but failed to sync custom claim`,
        error,
      );
    }
  }

  return { success: true };
}

export async function getAdminOrdersAction(): Promise<AdminOrderRecord[]> {
  await requireAdmin();
  const snapshot = await getAdminDb().collection("orders").get();
  return snapshot.docs
    .map((docSnap) => {
      const data = docSnap.data();
      const createdAtValue = data.createdAt;
      const createdAtDate: Date =
        createdAtValue && typeof createdAtValue.toDate === "function"
          ? createdAtValue.toDate()
          : new Date(createdAtValue ?? Date.now());
      return {
        id: docSnap.id,
        userId: String(data.userId ?? "guest"),
        userName: String(data.userName ?? "Customer"),
        totalAmount: Number(data.totalAmount ?? 0),
        status: (data.status as OrderStatus) ?? OrderStatus.Pending,
        createdAtIso: createdAtDate.toISOString(),
      };
    })
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
}

export async function updateAdminOrderStatusAction(
  orderId: string,
  newStatus: OrderStatus,
) {
  await requireAdmin();
  if (!Object.values(OrderStatus).includes(newStatus)) {
    throw new Error("Invalid order status");
  }
  await getAdminDb()
    .collection("orders")
    .doc(orderId)
    .update({ status: newStatus });
  return { success: true };
}
