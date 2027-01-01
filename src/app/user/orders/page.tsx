"use client";
import { useEffect, useState } from "react";
import { useAuthContext } from "@/app/AuthContextProvider";
import getOrders from "./Orders";
import { LoadingSpinner } from "@/app/components/LoadingSpinner";
import { OrderProps } from "@/types/types";
import OrderTable from "@/app/components/OrderTable";

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuthContext();
  const [resolvedOrders, setResolvedOrders] = useState<{
    uid: string;
    items: OrderProps[];
  } | null>(null);

  useEffect(() => {
    const uid = user?.id;
    if (authLoading || !uid) return;

    let cancelled = false;
    const fetchOrders = async () => {
      try {
        const userOrders = await getOrders();
        if (!cancelled) {
          setResolvedOrders({ uid, items: userOrders });
        }
      } catch (error) {
        console.warn("Error fetching orders:", error);
        if (!cancelled) {
          setResolvedOrders({ uid, items: [] });
        }
      }
    };

    fetchOrders();
    return () => {
      cancelled = true;
    };
  }, [user?.id, authLoading]);

  const isFetchingForCurrentUser = Boolean(
    user?.id && resolvedOrders?.uid !== user.id,
  );

  if (authLoading || isFetchingForCurrentUser) {
    return <LoadingSpinner />;
  }

  const orders =
    user?.id && resolvedOrders?.uid === user.id ? resolvedOrders.items : [];

  return <OrderTable orders={orders} />;
}
