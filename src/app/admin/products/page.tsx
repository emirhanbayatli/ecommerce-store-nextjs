"use client";
import { getProductsAction } from "../../actions/admin/products";
import Link from "next/link";
import { deleteProductAction } from "../../actions/admin/deleteAction";
import { useEffect, useState } from "react";
import { Product } from "../../../types/types";
import Image from "next/image";
import { LoadingSpinner } from "@/app/components/LoadingSpinner";
import { toast } from "sonner";
import {
  AlertDialogTrigger,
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

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function fetchProducts() {
      try {
        const data = await getProductsAction();
        if (!cancelled) {
          setProducts(data);
        }
      } catch (error) {
        console.error("Failed fetching products:", error);
        if (!cancelled) {
          toast.error("Failed to fetch products.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }
    fetchProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleDelete(id: string) {
    const res = await deleteProductAction(id);
    if (res.success) {
      toast.success(res.message);
      setProducts((currentProducts) =>
        currentProducts.filter((product) => product.id.toString() !== id),
      );
    } else {
      toast.error(res.message);
    }
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-wrap gap-4 justify-between items-center mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-50">
          Products
        </h1>
        <Button asChild data-testid="addNewBtn">
          <Link href="/admin/products/new">Add New Product</Link>
        </Button>
      </div>

      <div>
        {isLoading ? (
          <div className="flex justify-center items-center text-center py-12">
            <LoadingSpinner />
          </div>
        ) : products.length > 0 ? (
          <div className="border border-gray-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-900 overflow-hidden shadow-sm">
            <ul className="divide-y divide-gray-100 dark:divide-zinc-800">
              {products.map((product: Product) => (
                <li
                  key={product.id}
                  className="grid justify-items-center grid-cols-1 sm:grid-cols-5 gap-4 place-items-center p-4 sm:p-5"
                >
                  <div className="w-20 h-20 rounded-xl bg-gray-50 dark:bg-zinc-800/60 overflow-hidden">
                    <Image
                      src={product.images?.[0] ?? "/error-image.png"}
                      alt={product.title}
                      width={80}
                      height={80}
                      className="w-full h-full object-contain p-1.5"
                    />
                  </div>
                  <span className="text-center font-medium text-gray-900 dark:text-zinc-100">
                    <Link
                      href={`/products/${product.id}`}
                      className="hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline"
                    >
                      {product.title}
                    </Link>
                  </span>
                  <span className="font-semibold text-gray-800 dark:text-zinc-200">
                    {product.price} $
                  </span>

                  <Button asChild variant="outline" className="w-full sm:w-auto">
                    <Link href={`/admin/products/${product.id}/edit`}>
                      Edit
                    </Link>
                  </Button>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" className="w-full sm:w-auto">
                        Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This action is permanent and cannot be undone. Are you
                          sure you want to delete this product?
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(product.id.toString())}
                        >
                          Yes, Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500 dark:text-zinc-400">
            No products found. Click &quot;Add New Product&quot; to create one.
          </div>
        )}
      </div>
    </div>
  );
}
