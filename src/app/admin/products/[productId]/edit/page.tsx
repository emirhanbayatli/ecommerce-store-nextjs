"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { toast } from "sonner";
import { db } from "@/utils/firebase";
import { Product } from "@/types/types";
import {
  editProductAction,
  ProductFormState,
} from "@/app/actions/admin/products";
import { LoadingSpinner } from "@/app/components/LoadingSpinner";
import { ProductForm } from "@/app/components/admin/ProductForm";
import { logger } from "@/utils/logger";

const initialState: ProductFormState = {
  success: false,
  inputs: {},
  errors: {},
};

export default function EditProduct() {
  const [state, formAction, isPending] = useActionState<
    ProductFormState,
    FormData
  >(editProductAction, initialState);

  const params = useParams<{ productId: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [notFoundError, setNotFoundError] = useState(false);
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

  useEffect(() => {
    if (!params?.productId) return;
    let cancelled = false;
    async function fetchData() {
      try {
        const docRef = doc(db, "products", params.productId);
        const docSnap = await getDoc(docRef);
        if (cancelled) return;
        if (docSnap.exists()) {
          setProduct(docSnap.data() as Product);
        } else {
          setNotFoundError(true);
          toast.error("No such document!");
        }
      } catch (error) {
        logger.error("editProduct", "Failed to load product details", error);
        if (!cancelled) {
          setNotFoundError(true);
          toast.error("Failed to load product details.");
        }
      }
    }
    fetchData();
    return () => {
      cancelled = true;
    };
  }, [params?.productId]);

  if (isPending) {
    return (
      <div className="flex flex-col justify-center items-center py-24">
        <LoadingSpinner label="Updating product..." />
      </div>
    );
  }

  if (notFoundError) {
    return (
      <div className="max-w-4xl mx-auto my-12 rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-8 text-center space-y-4">
        <p className="text-red-700 dark:text-red-300 font-medium">
          Product could not be found or loaded.
        </p>
        <Link
          href="/admin/products"
          className="inline-flex rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Back to Products
        </Link>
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
          Edit Product
        </h1>
        {product?.title && (
          <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400 truncate">
            {product.title}
          </p>
        )}
      </div>

      {product ? (
        <ProductForm
          mode="edit"
          productId={params.productId}
          product={product}
          state={state}
          formAction={formAction}
        />
      ) : (
        <div className="flex justify-center items-center py-20">
          <LoadingSpinner />
        </div>
      )}
    </div>
  );
}
