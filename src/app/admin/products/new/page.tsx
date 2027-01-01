"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  addNewProductAction,
  ProductFormState,
} from "@/app/actions/admin/products";
import { LoadingSpinner } from "@/app/components/LoadingSpinner";
import { ProductForm } from "@/app/components/admin/ProductForm";

const initialState: ProductFormState = {
  success: false,
  inputs: {},
  errors: {},
};

export default function AdminNewProduct() {
  const [state, formAction, isPending] = useActionState<
    ProductFormState,
    FormData
  >(addNewProductAction, initialState);
  const router = useRouter();

  useEffect(() => {
    if (state.message) {
      if (state.success) {
        toast.success(state.message);
        router.push("/admin/products");
      } else {
        toast.error(state.message);
      }
    }
  }, [state, router]);

  if (isPending) {
    return (
      <div className="flex flex-col justify-center items-center py-24">
        <LoadingSpinner label="Saving product..." />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-12 space-y-6">
      <div className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-xs">
        <Link
          href="/admin/products"
          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          ← Back to Products
        </Link>
        <h1 className="mt-1.5 font-bold text-2xl sm:text-3xl text-gray-900 dark:text-zinc-50">
          Add a New Product
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
          Fill out the product details, pricing, stock, and upload up to 4.5 MB
          per image.
        </p>
      </div>
      <ProductForm mode="create" state={state} formAction={formAction} />
    </div>
  );
}
