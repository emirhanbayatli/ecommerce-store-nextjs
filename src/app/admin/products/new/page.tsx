"use client";

import { useActionState, useEffect } from "react";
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
      <div className="flex justify-center items-center py-20">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <h1 className="my-8 font-bold text-2xl text-center">Add a New Product</h1>
      <ProductForm mode="create" state={state} formAction={formAction} />
    </div>
  );
}
