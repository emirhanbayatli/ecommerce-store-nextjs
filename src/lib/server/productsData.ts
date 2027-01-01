import "server-only";
import { unstable_cache } from "next/cache";
import { FieldPath } from "firebase-admin/firestore";
import {
  AvailabilityStatus,
  Product,
  ReturnPolicy,
  Review,
  Status,
} from "@/types/types";
import { getAdminDb } from "./firebaseAdmin";
import { logger } from "@/utils/logger";

export const FALLBACK_PRODUCT_IMAGE = "/error-image.png";
export const PRODUCTS_CACHE_TAG = "products";

export function normalizeProductDoc(
  id: string,
  data: Record<string, unknown>,
): Product {
  const rawImages = Array.isArray(data.images)
    ? data.images.filter(
        (img: unknown): img is string =>
          typeof img === "string" && img.trim().length > 0,
      )
    : [];
  const rawThumbnail =
    typeof data.thumbnail === "string" && data.thumbnail.trim().length > 0
      ? data.thumbnail
      : (rawImages[0] ?? FALLBACK_PRODUCT_IMAGE);

  const dims =
    data.dimensions && typeof data.dimensions === "object"
      ? (data.dimensions as Record<string, unknown>)
      : {};
  const meta =
    data.meta && typeof data.meta === "object"
      ? (data.meta as Record<string, unknown>)
      : {};

  return {
    id,
    title: String(data.title ?? ""),
    description: String(data.description ?? ""),
    category: data.category as Product["category"],
    price: Number(data.price ?? 0),
    discountPercentage: Number(data.discountPercentage ?? 0),
    stock: Number(data.stock ?? 0),
    tags: Array.isArray(data.tags) ? (data.tags as Product["tags"]) : [],
    brand: String(data.brand ?? ""),
    sku: String(data.sku ?? ""),
    weight: Number(data.weight ?? 0),
    dimensions: {
      width: Number(dims.width ?? 0),
      height: Number(dims.height ?? 0),
      depth: Number(dims.depth ?? 0),
    },
    warrantyInformation: String(data.warrantyInformation ?? ""),
    shippingInformation: String(data.shippingInformation ?? ""),
    availabilityStatus:
      (data.availabilityStatus as AvailabilityStatus) ??
      AvailabilityStatus.IN_STOCK,
    minimumOrderQuantity: Number(data.minimumOrderQuantity ?? 1),
    returnPolicy:
      (data.returnPolicy as ReturnPolicy) ?? ReturnPolicy.NO_RETURN,
    images: rawImages.length > 0 ? rawImages : [rawThumbnail],
    thumbnail: rawThumbnail,
    rating: typeof data.rating === "number" ? data.rating : undefined,
    reviews: Array.isArray(data.reviews) ? (data.reviews as Review[]) : undefined,
    meta: {
      createdAt: String(meta.createdAt ?? "0"),
      updatedAt: String(meta.updatedAt ?? "0"),
      barcode: String(meta.barcode ?? ""),
      qrCode: String(meta.qrCode ?? ""),
    },
    stripeProductId:
      typeof data.stripeProductId === "string"
        ? data.stripeProductId
        : undefined,
    stripePriceId:
      typeof data.stripePriceId === "string" ? data.stripePriceId : undefined,
    status: (data.status as Status) ?? Status.standard,
  };
}

async function queryAllProductsFromDb(): Promise<Product[]> {
  const snapshot = await getAdminDb().collection("products").get();
  return snapshot.docs.map((docSnap) =>
    normalizeProductDoc(
      docSnap.id,
      docSnap.data() as Record<string, unknown>,
    ),
  );
}

async function queryProductByIdFromDb(id: string): Promise<Product | null> {
  if (!id) {
    return null;
  }
  const docSnap = await getAdminDb().collection("products").doc(id).get();
  if (!docSnap.exists) {
    return null;
  }
  return normalizeProductDoc(
    docSnap.id,
    docSnap.data() as Record<string, unknown>,
  );
}

export async function fetchAllProductsFromDb(): Promise<Product[]> {
  try {
    return await queryAllProductsFromDb();
  } catch (error) {
    logger.error("productsData", "Error fetching all products from DB", error);
    return [];
  }
}

export async function fetchProductByIdFromDb(
  id: string,
): Promise<Product | null> {
  if (!id) {
    return null;
  }
  try {
    return await queryProductByIdFromDb(id);
  } catch (error) {
    logger.error("productsData", `Error fetching product ${id} from DB`, error);
    return null;
  }
}

export async function fetchProductsByIdsFromDb(
  ids: string[],
): Promise<Product[]> {
  const uniqueIds = Array.from(
    new Set(ids.filter((id) => typeof id === "string" && id.trim().length > 0)),
  );
  if (uniqueIds.length === 0) {
    return [];
  }

  try {
    const db = getAdminDb();
    const results: Product[] = [];
    const chunkSize = 30;

    for (let i = 0; i < uniqueIds.length; i += chunkSize) {
      const chunk = uniqueIds.slice(i, i + chunkSize);
      const snapshot = await db
        .collection("products")
        .where(FieldPath.documentId(), "in", chunk)
        .get();

      for (const docSnap of snapshot.docs) {
        results.push(
          normalizeProductDoc(
            docSnap.id,
            docSnap.data() as Record<string, unknown>,
          ),
        );
      }
    }

    return results;
  } catch (error) {
    logger.error("productsData", "Error fetching products by IDs", error);
    return [];
  }
}

const cachedAllProducts = unstable_cache(
  queryAllProductsFromDb,
  ["all-products"],
  {
    tags: [PRODUCTS_CACHE_TAG],
    revalidate: 300,
  },
);

const cachedProductById = unstable_cache(
  queryProductByIdFromDb,
  ["product-by-id"],
  {
    tags: [PRODUCTS_CACHE_TAG],
    revalidate: 300,
  },
);

export async function getCachedProducts(): Promise<Product[]> {
  try {
    return await cachedAllProducts();
  } catch (error) {
    logger.error("productsData", "Error loading cached products", error);
    return [];
  }
}

export async function getCachedProductById(
  id: string,
): Promise<Product | null> {
  if (!id) {
    return null;
  }
  try {
    return await cachedProductById(id);
  } catch (error) {
    logger.error("productsData", `Error loading cached product ${id}`, error);
    return null;
  }
}
