"use server";
import { vercelBlobDeleteAction } from "../../../utils/vercelDeleteAction";
import { doc, getDoc, deleteDoc } from "firebase/firestore";
import { db } from "../../../utils/firebase";
import { deleteProductStripe } from "./utilsStripe";
import { requireAdmin } from "@/utils/serverAuth";
import { revalidatePath } from "next/cache";

export async function deleteProductAction(id: string) {
  try {
    await requireAdmin();
  } catch {
    return {
      success: false,
      message: "Unauthorized: Admin privileges required.",
    };
  }

  try {
    const productRef = doc(db, "products", id);
    const docSnap = await getDoc(productRef);

    if (!docSnap.exists()) {
      return {
        success: false,
        message: `Product with ID ${id} was not found.`,
      };
    }

    const product = docSnap.data();
    const imageUrls: string[] = Array.isArray(product?.images)
      ? product.images
      : [];
    const thumbnailUrl: string =
      typeof product?.thumbnail === "string" ? product.thumbnail : "";

    if (product?.stripeProductId) {
      await deleteProductStripe(product.stripeProductId, product.stripePriceId);
    }

    await deleteDoc(productRef);

    for (const imageUrl of imageUrls) {
      if (typeof imageUrl === "string" && imageUrl.startsWith("http")) {
        await vercelBlobDeleteAction(imageUrl);
      }
    }

    if (thumbnailUrl && thumbnailUrl.startsWith("http")) {
      await vercelBlobDeleteAction(thumbnailUrl);
    }

    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/admin/products");

    return {
      success: true,
      message: `Product with ID ${id} was deleted successfully.`,
    };
  } catch (error) {
    console.error("Failed to delete product:", id, error);
    return { success: false, message: "Failed to delete product." };
  }
}
