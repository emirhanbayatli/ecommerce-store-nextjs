"use client";
import { useEffect, useState } from "react";
import { useAuthContext } from "@/app/AuthContextProvider";
import getOrders from "./Orders";
import { LoadingSpinner } from "@/app/components/LoadingSpinner";
import { OrderProps } from "@/types/types";
import OrderTable from "@/app/components/OrderTable";

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuthContext();
  const [orders, setOrders] = useState<OrderProps[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user?.id) {
      setOrders([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const fetchOrders = async () => {
      try {
        const userOrders = await getOrders();
        if (!cancelled) {
          setOrders(userOrders);
        }
      } catch (error) {
        console.warn("Error fetching orders:", error);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchOrders();
    return () => {
      cancelled = true;
    };
  }, [user?.id, authLoading]);

  if (loading || authLoading) {
    return <LoadingSpinner />;
  }

  return <OrderTable orders={orders} />;
}
