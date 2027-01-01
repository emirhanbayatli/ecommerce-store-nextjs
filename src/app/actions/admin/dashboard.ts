"use server";

import { getAdminDb } from "@/lib/server/firebaseAdmin";
import { requireAdmin } from "@/utils/serverAuth";
import { OrderStatus } from "@/types/types";

export interface LowStockProduct {
  id: string;
  title: string;
  stock: number;
  category: string;
  price: number;
}

export interface RecentOrderSummary {
  id: string;
  userName: string;
  totalAmount: number;
  status: OrderStatus;
  createdAtIso: string;
}

export interface AdminDashboardStats {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  totalProducts: number;
  totalCustomers: number;
  lowStockCount: number;
  lowStockProducts: LowStockProduct[];
  recentOrders: RecentOrderSummary[];
  statusCounts: Record<OrderStatus, number>;
}

export async function getAdminDashboardStatsAction(): Promise<AdminDashboardStats> {
  await requireAdmin();
  const db = getAdminDb();

  const [productsSnap, ordersSnap, usersSnap] = await Promise.all([
    db.collection("products").get(),
    db.collection("orders").get(),
    db.collection("users").get(),
  ]);

  const allProducts = productsSnap.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      title: String(data.title ?? "Untitled"),
      stock: Number(data.stock ?? 0),
      category: String(data.category ?? "General"),
      price: Number(data.price ?? 0),
    };
  });

  const lowStockAll = allProducts
    .filter((p) => p.stock <= 5)
    .sort((a, b) => a.stock - b.stock);

  const statusCounts: Record<OrderStatus, number> = {
    [OrderStatus.Pending]: 0,
    [OrderStatus.Paid]: 0,
    [OrderStatus.Shipped]: 0,
    [OrderStatus.Delivered]: 0,
    [OrderStatus.Canceled]: 0,
  };

  let totalRevenue = 0;
  const parsedOrders: RecentOrderSummary[] = ordersSnap.docs.map((docSnap) => {
    const data = docSnap.data();
    const status =
      Object.values(OrderStatus).includes(data.status as OrderStatus)
        ? (data.status as OrderStatus)
        : OrderStatus.Pending;
    const totalAmount = Number(data.totalAmount ?? 0);

    statusCounts[status] = (statusCounts[status] ?? 0) + 1;
    if (status !== OrderStatus.Canceled) {
      totalRevenue += totalAmount;
    }

    const createdAtValue = data.createdAt;
    const createdAtDate: Date =
      createdAtValue && typeof createdAtValue.toDate === "function"
        ? createdAtValue.toDate()
        : new Date(createdAtValue ?? Date.now());

    return {
      id: docSnap.id,
      userName: String(data.userName ?? "Customer"),
      totalAmount,
      status,
      createdAtIso: createdAtDate.toISOString(),
    };
  });

  parsedOrders.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

  return {
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    totalOrders: parsedOrders.length,
    pendingOrders:
      statusCounts[OrderStatus.Pending] + statusCounts[OrderStatus.Paid],
    totalProducts: allProducts.length,
    totalCustomers: usersSnap.size,
    lowStockCount: lowStockAll.length,
    lowStockProducts: lowStockAll.slice(0, 8),
    recentOrders: parsedOrders.slice(0, 5),
    statusCounts,
  };
}
