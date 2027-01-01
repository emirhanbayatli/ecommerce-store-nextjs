"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CURRENCY_SYMBOL } from "@/utils/uiUtils";
import { logger } from "@/utils/logger";
import { OrderStatus } from "@/types/types";
import { Button } from "@/app/components/ui/button";
import { LoadingSpinner } from "@/app/components/LoadingSpinner";
import {
  AdminOrderRecord,
  getAdminOrdersAction,
  updateAdminOrderStatusAction,
} from "@/app/actions/admin/usersAndOrders";

const PAGE_SIZE = 10;

export default function Orders() {
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [selectedStatus, setSelectedStatus] = useState<{
    [orderId: string]: OrderStatus;
  }>({});

  useEffect(() => {
    async function fetchOrders() {
      try {
        const data = await getAdminOrdersAction();
        setOrders(data);
      } catch (error) {
        logger.error("admin/orders", "Error fetching orders", error);
        toast.error("Failed to fetch orders.");
      } finally {
        setLoading(false);
      }
    }
    fetchOrders();
  }, []);

  const allOrderStatus = Object.values(OrderStatus);

  async function updateOrderStatus(orderId: string, newStatus: OrderStatus) {
    try {
      await updateAdminOrderStatusAction(orderId, newStatus);

      setOrders((prevOrders) =>
        prevOrders.map((order) =>
          order.id === orderId ? { ...order, status: newStatus } : order,
        ),
      );

      setSelectedStatus((prev) => {
        const newState = { ...prev };
        delete newState[orderId];
        return newState;
      });

      toast.success("Order status updated successfully");
    } catch (error) {
      logger.error("admin/orders", "Order status update failed", error);
      toast.error("Order status update failed");
    }
  }

  const handleRadioChange = (orderId: string, newStatus: OrderStatus) => {
    setSelectedStatus((prev) => ({
      ...prev,
      [orderId]: newStatus,
    }));
  };

  const totalPages = Math.max(1, Math.ceil(orders.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedOrders = orders.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 font-inter overflow-x-hidden shadow-sm">
      <div className="flex-1 px-4 sm:px-8 py-6 flex justify-center">
        <div className="flex flex-col max-w-6xl w-full">
          <div className="flex flex-col sm:flex-row justify-between gap-3 p-2">
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-50">
                Orders
              </h1>
              <p className="text-sm text-gray-500 dark:text-zinc-400">
                Manage and track all customer orders ({orders.length})
              </p>
            </div>
          </div>

          <div className="overflow-x-auto px-2 py-4">
            <table className="min-w-full border border-gray-200 dark:border-zinc-800 rounded-xl overflow-hidden">
              <thead className="bg-gray-50 dark:bg-zinc-950">
                <tr>
                  {[
                    "Order Number",
                    "Customer",
                    "Order Date",
                    "Total Amount",
                    "Status",
                    "Actions",
                  ].map((col) => (
                    <th
                      key={col}
                      className="px-4 py-3 text-left text-sm font-medium text-gray-900 dark:text-zinc-100 whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginatedOrders.length > 0 ? (
                  paginatedOrders.map((order) => {
                    const currentDisplayStatus =
                      selectedStatus[order.id] || order.status;

                    const isButtonDisabled =
                      !selectedStatus[order.id] ||
                      selectedStatus[order.id] === order.status;

                    return (
                      <tr
                        key={order.id}
                        className="border-t border-gray-200 dark:border-zinc-800"
                      >
                        <td className="px-4 py-3 text-xs font-mono text-gray-900 dark:text-zinc-100 align-top">
                          {order.id}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700 dark:text-zinc-300 align-top whitespace-nowrap">
                          {order.userName}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-zinc-400 align-top whitespace-nowrap">
                          {new Date(order.createdAtIso).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-gray-900 dark:text-zinc-100 align-top whitespace-nowrap">
                          {CURRENCY_SYMBOL}
                          {order.totalAmount.toFixed(2)}
                        </td>

                        <td className="px-4 py-3 text-sm">
                          <div className="flex flex-wrap gap-x-3 gap-y-2 text-gray-700 dark:text-zinc-300">
                            {allOrderStatus.map((status) => (
                              <label
                                key={status}
                                className="flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                              >
                                <input
                                  type="radio"
                                  name={`status-${order.id}`}
                                  value={status}
                                  checked={currentDisplayStatus === status}
                                  onChange={() =>
                                    handleRadioChange(order.id, status)
                                  }
                                />
                                {status}
                              </label>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <Button
                            size="sm"
                            onClick={() =>
                              updateOrderStatus(
                                order.id,
                                selectedStatus[order.id],
                              )
                            }
                            disabled={isButtonDisabled}
                            className="whitespace-nowrap"
                          >
                            Update Status
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-gray-500 dark:text-zinc-400"
                    >
                      No orders found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 text-sm text-gray-600 dark:text-zinc-400">
              <span>
                Page {currentPage} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
