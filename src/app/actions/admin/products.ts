"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { Product } from "@/types/types";
import { productSchema, parseProductFormData } from "@/schemas/product";
import { getAdminDb } from "@/lib/server/firebaseAdmin";
import {
  FALLBACK_PRODUCT_IMAGE,
  PRODUCTS_CACHE_TAG,
  fetchAllProductsFromDb,
  fetchProductsByIdsFromDb,
  getCachedProducts,
} from "@/lib/server/productsData";
import { vercelBlobPutAction } from "@/utils/vercelBlob";
import { vercelBlobDeleteAction } from "@/utils/vercelDeleteAction";
import { requireAdmin } from "@/utils/serverAuth";
import { logger } from "@/utils/logger";
import { notifyStockAlertsForProduct } from "@/lib/server/stockAlerts";
import {
  addProductStripe,
  deleteProductStripe,
  toUnitAmountCents,
  updateProductStripe,
} from "./utilsStripe";

export interface ProductFormState {
  success: boolean;
  message?: string;
  inputs?: Partial<Product>;
  errors?: {
    [K in keyof Product]?: string[];
  };
  data?: Product;
}

export type NewProductFormState = ProductFormState;
export type EditProductFormState = ProductFormState;

export async function addNewProductAction(
  currentState: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  void currentState;
  try {
    await requireAdmin();
  } catch (error) {
    logger.warn("products", "Unauthorized addNewProductAction attempt", error);
    return {
      success: false,
      message: "Unauthorized: Admin privileges required.",
    };
  }

  const rawData = parseProductFormData(formData);
  const result = productSchema.safeParse(rawData);

  if (!result.success) {
    return {
      success: false,
      message: "Please correct the form input",
      inputs: { ...rawData },
      errors: result.error.flatten().fieldErrors,
    };
  }

  const existingProducts = await fetchAllProductsFromDb();
  const normalizedTitle = result.data.title.trim().toLowerCase();
  const duplicate = existingProducts.find(
    (product) => product.title.trim().toLowerCase() === normalizedTitle,
  );
  if (duplicate) {
    return {
      success: false,
      message: "A product with this title already exists.",
      inputs: { ...rawData },
      errors: {
        title: ["Two products cannot have the same title!"],
      },
    };
  }

  const id = Date.now().toString();
  const dateNow = Date.now().toString();
  let uploadedImages: string[] = [];
  let uploadedThumbnail = "";

  try {
    const blobResult = await vercelBlobPutAction({
      formData,
      rawData,
      id,
    });

    if (!blobResult.success) {
      return {
        success: false,
        message: blobResult.message || "Failed adding images",
        inputs: { ...rawData },
        errors: blobResult.errors,
      };
    }

    uploadedImages = blobResult.data?.images ?? [];
    uploadedThumbnail = blobResult.data?.thumbnail ?? "";
  } catch (error) {
    logger.error("products", "Blob upload failed while creating product", error);
    return {
      success: false,
      message: "Failed uploading images to storage.",
      inputs: { ...rawData },
    };
  }

  const finalImages =
    uploadedImages.length > 0
      ? uploadedImages
      : uploadedThumbnail
        ? [uploadedThumbnail]
        : [FALLBACK_PRODUCT_IMAGE];
  const finalThumbnail = uploadedThumbnail || finalImages[0];

  let createdStripe: { stripeProductId: string; stripePriceId: string } | null =
    null;

  try {
    createdStripe = await addProductStripe(result);

    await getAdminDb()
      .collection("products")
      .doc(id)
      .set({
        title: result.data.title,
        description: result.data.description,
        category: result.data.category,
        price: result.data.price,
        discountPercentage: result.data.discountPercentage,
        stock: result.data.stock,
        tags: result.data.tags,
        brand: result.data.brand,
        sku: result.data.sku,
        weight: result.data.weight,
        dimensions: result.data.dimensions,
        warrantyInformation: result.data.warrantyInformation,
        shippingInformation: result.data.shippingInformation,
        availabilityStatus: result.data.availabilityStatus,
        minimumOrderQuantity: result.data.minimumOrderQuantity,
        returnPolicy: result.data.returnPolicy,
        images: finalImages,
        thumbnail: finalThumbnail,
        meta: {
          createdAt: dateNow,
          updatedAt: dateNow,
        },
        stripeProductId: createdStripe.stripeProductId,
        stripePriceId: createdStripe.stripePriceId,
        status: result.data.status,
      });

    revalidateTag(PRODUCTS_CACHE_TAG, { expire: 0 });
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/admin/products");

    return {
      success: true,
      message: "The product is created successfully",
      data: {
        id,
        ...result.data,
        rating: 0,
        images: finalImages,
        thumbnail: finalThumbnail,
        stripeProductId: createdStripe.stripeProductId,
        stripePriceId: createdStripe.stripePriceId,
        meta: {
          createdAt: dateNow,
          updatedAt: dateNow,
          barcode: "",
          qrCode: "",
        },
      },
    };
  } catch (err) {
    logger.error("products", "Error adding a new product to Firestore", err);
    if (createdStripe?.stripeProductId) {
      await deleteProductStripe(
        createdStripe.stripeProductId,
        createdStripe.stripePriceId,
      );
    }
    for (const img of uploadedImages) {
      await vercelBlobDeleteAction(img);
    }
    if (uploadedThumbnail) {
      await vercelBlobDeleteAction(uploadedThumbnail);
    }
    return {
      success: false,
      message: "Failed creating a new product in the database",
      inputs: { ...rawData },
    };
  }
}

export async function getProductsAction(): Promise<Product[]> {
  return getCachedProducts();
}

export async function getProductsByIdsAction(
  ids: string[],
): Promise<Product[]> {
  return fetchProductsByIdsFromDb(ids);
}

export async function searchProductsAction(
  rawQuery: string,
): Promise<
  Array<{
    id: string;
    title: string;
    category: string;
    price: number;
    discountPercentage: number;
    imageUrl: string;
  }>
> {
  const q = rawQuery.trim().toLowerCase();
  if (q.length < 2) {
    return [];
  }

  const all = await getCachedProducts();
  return all
    .filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q),
    )
    .slice(0, 6)
    .map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      price: p.price,
      discountPercentage: p.discountPercentage,
      imageUrl: p.images[0] ?? FALLBACK_PRODUCT_IMAGE,
    }));
}

export async function editProductAction(
  currentState: ProductFormState | null,
  formData: FormData,
): Promise<ProductFormState> {
  void currentState;
  try {
    await requireAdmin();
  } catch (error) {
    logger.warn("products", "Unauthorized editProductAction attempt", error);
    return {
      success: false,
      message: "Unauthorized: Admin privileges required.",
    };
  }

  const rawInputFields = parseProductFormData(formData);
  const result = productSchema.safeParse(rawInputFields);
  if (!result.success) {
    return {
      success: false,
      message: "Please correct the form input",
      inputs: { ...rawInputFields },
      errors: result.error.flatten().fieldErrors,
    };
  }

  const productId = String(formData.get("productId") ?? "");
  if (!productId) {
    return {
      success: false,
      message: "Missing product ID",
      inputs: { ...rawInputFields },
    };
  }

  const productRef = getAdminDb().collection("products").doc(productId);
  const productSnap = await productRef.get();
  if (!productSnap.exists) {
    return {
      success: false,
      message: "Product not found in database",
      inputs: { ...rawInputFields },
    };
  }

  const existingProducts = await fetchAllProductsFromDb();
  const normalizedTitle = result.data.title.trim().toLowerCase();
  const duplicate = existingProducts.find(
    (p) =>
      p.id !== productId && p.title.trim().toLowerCase() === normalizedTitle,
  );
  if (duplicate) {
    return {
      success: false,
      message: "Another product already uses this title.",
      inputs: { ...rawInputFields },
      errors: {
        title: ["Two products cannot have the same title!"],
      },
    };
  }

  const existingData = (productSnap.data() ?? {}) as Record<string, unknown>;
  const previousStock = Number(existingData.stock ?? 0);
  const existingImages: string[] = Array.isArray(existingData.images)
    ? existingData.images.filter((v): v is string => typeof v === "string")
    : [];
  const existingThumbnail: string =
    typeof existingData.thumbnail === "string" ? existingData.thumbnail : "";

  const images = formData.getAll("images") as File[];
  const thumbnail = formData.get("thumbnail") as File | null;

  const imagesSelected = images.some(
    (image) => image && typeof image.size === "number" && image.size > 0,
  );
  const thumbnailSelected = Boolean(
    thumbnail && typeof thumbnail.size === "number" && thumbnail.size > 0,
  );

  let imageUrls = existingImages;
  let thumbnailUrl = existingThumbnail;

  if (imagesSelected || thumbnailSelected) {
    try {
      const blobResult = await vercelBlobPutAction({
        formData,
        rawData: rawInputFields,
        id: `${productId}-${Date.now()}`,
      });

      if (!blobResult.success) {
        return {
          success: false,
          message: blobResult.message || "Failed updating images",
          inputs: { ...rawInputFields },
          errors: blobResult.errors,
        };
      }

      if (imagesSelected && blobResult.data?.images?.length) {
        for (const oldImage of existingImages) {
          if (oldImage.startsWith("http")) {
            await vercelBlobDeleteAction(oldImage);
          }
        }
        imageUrls = blobResult.data.images;
      }

      if (thumbnailSelected && blobResult.data?.thumbnail) {
        if (existingThumbnail.startsWith("http")) {
          await vercelBlobDeleteAction(existingThumbnail);
        }
        thumbnailUrl = blobResult.data.thumbnail;
      }
    } catch (error) {
      logger.error("products", "Blob upload failed while editing product", error);
      return {
        success: false,
        message: "Failed updating images in storage.",
        inputs: { ...rawInputFields },
      };
    }
  }

  const currentStripeProductId =
    String(formData.get("stripeProductId") ?? "") ||
    String(existingData.stripeProductId ?? "");
  const currentStripePriceId =
    String(formData.get("stripePriceId") ?? "") ||
    String(existingData.stripePriceId ?? "");

  const previousUnitAmount = await toUnitAmountCents(
    Number(existingData.price ?? 0),
    Number(existingData.discountPercentage ?? 0),
  );

  const stripeResult = await updateProductStripe(
    currentStripeProductId,
    currentStripePriceId,
    result,
    previousUnitAmount,
  );

  if (!stripeResult.success) {
    return {
      success: false,
      message: "Failed updating product pricing in Stripe",
      inputs: { ...rawInputFields },
    };
  }

  const existingMeta =
    existingData.meta && typeof existingData.meta === "object"
      ? (existingData.meta as Record<string, unknown>)
      : {};

  try {
    await productRef.update({
      title: result.data.title,
      description: result.data.description,
      category: result.data.category,
      price: result.data.price,
      discountPercentage: result.data.discountPercentage,
      stock: result.data.stock,
      tags: result.data.tags,
      brand: result.data.brand,
      sku: result.data.sku,
      weight: result.data.weight,
      dimensions: result.data.dimensions,
      warrantyInformation: result.data.warrantyInformation,
      shippingInformation: result.data.shippingInformation,
      availabilityStatus: result.data.availabilityStatus,
      minimumOrderQuantity: result.data.minimumOrderQuantity,
      returnPolicy: result.data.returnPolicy,
      images: imageUrls.length > 0 ? imageUrls : [FALLBACK_PRODUCT_IMAGE],
      thumbnail: thumbnailUrl || imageUrls[0] || FALLBACK_PRODUCT_IMAGE,
      meta: {
        ...existingMeta,
        createdAt: String(existingMeta.createdAt ?? Date.now().toString()),
        updatedAt: Date.now().toString(),
      },
      stripeProductId: stripeResult.updatedProductId || currentStripeProductId,
      stripePriceId: stripeResult.newPriceId || currentStripePriceId,
      status: result.data.status,
    });

    revalidateTag(PRODUCTS_CACHE_TAG, { expire: 0 });
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${productId}`);
    revalidatePath("/admin/products");

    if (previousStock <= 0 && result.data.stock > 0) {
      try {
        await notifyStockAlertsForProduct(productId, result.data.title);
      } catch (alertError) {
        logger.warn(
          "products",
          `Product ${productId} restocked, but stock alerts failed`,
          alertError,
        );
      }
    }

    return {
      success: true,
      message: "The product is updated successfully",
    };
  } catch (error) {
    logger.error("products", `Error updating product ${productId}`, error);
    return {
      success: false,
      message: "Failed updating a product in the database",
      inputs: { ...rawInputFields },
    };
  }
}
