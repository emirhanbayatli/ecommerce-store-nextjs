"use client";

import { useActionState, useEffect, useState } from "react";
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
      <div className="flex justify-center items-center py-20">
        <LoadingSpinner />
      </div>
    );
  }

  if (notFoundError) {
    return (
      <div className="max-w-4xl mx-auto my-12 text-center text-red-600">
        Product could not be found or loaded.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto my-6 pb-12">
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
