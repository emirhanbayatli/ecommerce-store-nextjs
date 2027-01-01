import Link from "next/link";
import { OrderProps } from "@/types/types";
import { CURRENCY_SYMBOL } from "@/utils/uiUtils";

interface OrderTableProps {
  orders: OrderProps[];
}

export default function OrderTable({ orders }: OrderTableProps) {
  return (
    <div className="px-4 sm:px-10 py-8 flex justify-center min-h-[70vh]">
      <div className="flex flex-col max-w-5xl w-full">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-50 mb-6">
          My Orders
        </h1>
        <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
          <table className="min-w-full">
            <thead className="bg-gray-50 dark:bg-zinc-950 border-b border-gray-200 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-900 dark:text-zinc-100">
                  Order Number
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-900 dark:text-zinc-100">
                  Customer
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-900 dark:text-zinc-100">
                  Order Date
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-900 dark:text-zinc-100">
                  Total Amount
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-900 dark:text-zinc-100">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-900 dark:text-zinc-100">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-zinc-800">
              {orders.length > 0 ? (
                orders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-3 text-sm font-mono text-gray-900 dark:text-zinc-100">
                      {order.id}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700 dark:text-zinc-300">
                      {order.userName}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-zinc-400">
                      {order.createdAt.toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-900 dark:text-zinc-100">
                      {order.totalAmount + CURRENCY_SYMBOL}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center justify-center px-3 h-7 rounded-full bg-gray-100 dark:bg-zinc-800 text-gray-900 dark:text-zinc-100 text-xs font-semibold">
                        {order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <Link
                        href={`/user/orders/${order.id}`}
                        className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))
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
      </div>
    </div>
  );
}
