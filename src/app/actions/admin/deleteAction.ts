"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { getAdminDb } from "@/lib/server/firebaseAdmin";
import { PRODUCTS_CACHE_TAG } from "@/lib/server/productsData";
import { vercelBlobDeleteAction } from "@/utils/vercelDeleteAction";
import { requireAdmin } from "@/utils/serverAuth";
import { logger } from "@/utils/logger";
import { deleteProductStripe } from "./utilsStripe";

export async function deleteProductAction(id: string) {
  try {
    await requireAdmin();
  } catch (error) {
    logger.warn("deleteAction", "Unauthorized deleteProductAction attempt", error);
    return {
      success: false,
      message: "Unauthorized: Admin privileges required.",
    };
  }

  try {
    const productRef = getAdminDb().collection("products").doc(id);
    const docSnap = await productRef.get();

    if (!docSnap.exists) {
      return {
        success: false,
        message: `Product with ID ${id} was not found.`,
      };
    }

    const product = (docSnap.data() ?? {}) as Record<string, unknown>;
    const imageUrls: string[] = Array.isArray(product.images)
      ? product.images.filter((v): v is string => typeof v === "string")
      : [];
    const thumbnailUrl: string =
      typeof product.thumbnail === "string" ? product.thumbnail : "";

    if (typeof product.stripeProductId === "string" && product.stripeProductId) {
      await deleteProductStripe(
        product.stripeProductId,
        typeof product.stripePriceId === "string"
          ? product.stripePriceId
          : undefined,
      );
    }

    await productRef.delete();

    for (const imageUrl of imageUrls) {
      if (imageUrl.startsWith("http")) {
        await vercelBlobDeleteAction(imageUrl);
      }
    }

    if (thumbnailUrl && thumbnailUrl.startsWith("http")) {
      await vercelBlobDeleteAction(thumbnailUrl);
    }

    revalidateTag(PRODUCTS_CACHE_TAG, { expire: 0 });
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${id}`);
    revalidatePath("/admin/products");

    return {
      success: true,
      message: `Product with ID ${id} was deleted successfully.`,
    };
  } catch (error) {
    logger.error("deleteAction", `Failed to delete product ${id}`, error);
    return { success: false, message: "Failed to delete product." };
  }
}
