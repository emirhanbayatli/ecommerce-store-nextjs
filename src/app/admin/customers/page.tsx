"use client";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/app/components/ui/alert-dialog";
import { Button } from "@/app/components/ui/button";
import { LoadingSpinner } from "@/app/components/LoadingSpinner";
import {
  AdminCustomerRecord,
  getAdminCustomersAction,
  updateCustomerRoleAction,
} from "@/app/actions/admin/usersAndOrders";
import { logger } from "@/utils/logger";

const PAGE_SIZE = 10;

function getRoleStyles(role: string): string {
  if (role?.toLowerCase() === "admin" || role === "superAdmin") {
    return "bg-blue-100 text-blue-800";
  }
  return "bg-gray-100 text-gray-800";
}

function capitalize(text: string): string {
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatJoinedDate(value: string): string {
  if (!value) return "N/A";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "N/A" : parsed.toLocaleDateString();
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomerRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [selectedCustomer, setSelectedCustomer] =
    useState<AdminCustomerRecord | null>(null);

  useEffect(() => {
    async function fetchCustomers() {
      try {
        const customersList = await getAdminCustomersAction();
        setCustomers(customersList);
      } catch (error) {
        logger.error("admin/customers", "Error fetching customers", error);
        toast.error("Failed to fetch customers.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchCustomers();
  }, []);

  const handleOpenDialog = (customer: AdminCustomerRecord) => {
    setSelectedCustomer(customer);
    setDialogOpen(true);
  };

  async function handleConfirmToggleRole() {
    if (!selectedCustomer) return;

    setIsUpdating(true);

    const { id, role: currentRole } = selectedCustomer;
    const newRole: "admin" | "user" =
      currentRole === "admin" ? "user" : "admin";

    try {
      const res = await updateCustomerRoleAction(id, newRole);
      if (!res.success) {
        toast.error(res.message || "Failed to update role.");
        return;
      }

      setCustomers((prevCustomers) =>
        prevCustomers.map((customer) =>
          customer.id === id ? { ...customer, role: newRole } : customer,
        ),
      );
      toast.success("User role updated successfully.");
      setDialogOpen(false);
      setSelectedCustomer(null);
    } catch (error) {
      logger.error("admin/customers", "Error updating role", error);
      toast.error("Failed to update role.");
    } finally {
      setIsUpdating(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(customers.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedCustomers = customers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const currentRole = selectedCustomer?.role;
  const newRole = currentRole === "admin" ? "user" : "admin";

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-20">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div>
      <div className="min-h-screen flex flex-col bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 font-inter overflow-x-hidden">
        <div className="flex-1 px-4 sm:px-8 py-6 flex justify-center">
          <div className="flex flex-col max-w-5xl w-full">
            <div className="flex flex-col sm:flex-row justify-between gap-3 p-2">
              <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-50">
                  Customers
                </h1>
                <p className="text-sm text-gray-500 dark:text-zinc-400">
                  Manage and view all registered users ({customers.length})
                </p>
              </div>
            </div>

            <div className="overflow-x-auto px-2 py-4">
              <table className="min-w-full border border-gray-200 dark:border-zinc-800 rounded-xl overflow-hidden">
                <thead className="bg-gray-50 dark:bg-zinc-950">
                  <tr>
                    {[
                      "Name",
                      "Email",
                      "Phone",
                      "Role",
                      "Joined Date",
                      "Actions",
                    ].map((col) => (
                      <th
                        key={col}
                        className="px-4 py-3 text-left text-sm font-medium text-gray-900 dark:text-zinc-100"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paginatedCustomers.length > 0 ? (
                    paginatedCustomers.map((customer) => {
                      const isSuperAdmin = customer.role === "superAdmin";
                      return (
                        <tr
                          key={customer.id}
                          className="border-t border-gray-200 dark:border-zinc-800"
                        >
                          <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-zinc-100">
                            {customer.fullName || "—"}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-700 dark:text-zinc-300">
                            {customer.email}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-500 dark:text-zinc-400">
                            {customer.phone || "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${getRoleStyles(
                                customer.role,
                              )}`}
                            >
                              {capitalize(customer.role)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-500 dark:text-zinc-400">
                            {formatJoinedDate(customer.createdAt)}
                          </td>
                          <td className="px-4 py-3">
                            {isSuperAdmin ? (
                              <span className="text-xs text-gray-400 dark:text-zinc-500 font-medium">
                                Protected
                              </span>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-sm font-bold text-indigo-600 dark:text-indigo-400 p-0 h-auto"
                                onClick={() => handleOpenDialog(customer)}
                              >
                                Change Role
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-6 text-center text-gray-500 dark:text-zinc-400"
                      >
                        No customers found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 text-sm text-gray-600">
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
                    onClick={() =>
                      setPage((p) => Math.min(totalPages, p + 1))
                    }
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Role Change</AlertDialogTitle>
            <AlertDialogDescription>
              {selectedCustomer && (
                <>
                  Are you sure you want to change the role for{" "}
                  <strong>{selectedCustomer.email}</strong>?
                  <br />
                  This will change their role from{" "}
                  <strong>{capitalize(currentRole!)}</strong> to{" "}
                  <strong>{capitalize(newRole)}</strong>.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isUpdating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmToggleRole}
              disabled={isUpdating}
            >
              {isUpdating ? "Updating..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
