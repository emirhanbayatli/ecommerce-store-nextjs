"use server";
import { NewProductFormState } from "@/app/admin/products/new/page";
import { EditProductFormState } from "../../admin/products/[productId]/edit/page";
import {
  Category,
  Tags,
  Product,
  AvailabilityStatus,
  ReturnPolicy,
  Status,
} from "../../../types/types";
import { z } from "zod";
import { db, collections } from "../../../utils/firebase";
import { vercelBlobPutAction } from "../../../utils/vercelBlob";
import {
  getDocs,
  getDoc,
  collection,
  setDoc,
  doc,
  updateDoc,
} from "firebase/firestore";
import { addProductStripe, updateProductStripe } from "./utilsStripe";
import { vercelBlobDeleteAction } from "@/utils/vercelDeleteAction";
import { requireAdmin } from "@/utils/serverAuth";
import { revalidatePath } from "next/cache";

const FALLBACK_PRODUCT_IMAGE = "/error-image.png";

const productSchema = z.object({
  title: z
    .string()
    .min(3, "Title must be at least 3 characters long")
    .max(100, "Title must not exceed 100 characters"),
  description: z
    .string()
    .min(50, "Description must be at least 50 characters long")
    .max(500, "Description must not exceed 500 characters"),
  category: z.nativeEnum(Category, {
    errorMap: () => ({ message: "Please select a valid category" }),
  }),
  price: z
    .number()
    .min(0, "Price must be zero or a positive number")
    .max(9999999999, "Price cannot exceed 9,999,999,999"),
  discountPercentage: z
    .number()
    .min(0, "Discount must be at least 0%")
    .max(100, "Discount cannot exceed 100%"),
  stock: z
    .number()
    .min(0, "Stock must be zero or a positive number")
    .max(9999999999, "Stock cannot exceed 9,999,999,999"),
  tags: z.array(z.nativeEnum(Tags), {
    errorMap: () => ({ message: "Please select valid tags" }),
  }),
  brand: z
    .string()
    .min(2, "Brand must be at least 2 characters")
    .max(50, "Brand must not exceed 50 characters"),
  sku: z
    .string()
    .min(1, "SKU is required")
    .max(100, "SKU must not exceed 100 characters"),
  weight: z
    .number()
    .min(0, "Weight must be zero or a positive number")
    .max(9999999999, "Weight cannot exceed 9,999,999,999 grams"),
  dimensions: z.object({
    width: z
      .number()
      .min(0, "Width must be zero or positive")
      .max(999999, "Width cannot exceed 999999 cm"),
    height: z
      .number()
      .min(0, "Height must be zero or positive")
      .max(999999, "Height cannot exceed 999999 cm"),
    depth: z
      .number()
      .min(0, "Depth must be zero or positive")
      .max(999999, "Depth cannot exceed 999999 cm"),
  }),
  warrantyInformation: z
    .string()
    .min(1, "Warranty information is required")
    .max(500, "Warranty information must not exceed 500 characters"),
  shippingInformation: z
    .string()
    .min(1, "Shipping information is required")
    .max(500, "Shipping information must not exceed 500 characters"),
  availabilityStatus: z.nativeEnum(AvailabilityStatus, {
    errorMap: () => ({ message: "Please choose an availability status" }),
  }),
  minimumOrderQuantity: z
    .number()
    .min(1, "Minimum order must be at least 1")
    .max(9999999999, "Minimum order cannot exceed 9,999,999,999"),
  returnPolicy: z.nativeEnum(ReturnPolicy, {
    errorMap: () => ({ message: "Please select a return policy" }),
  }),
  status: z.nativeEnum(Status, {
    errorMap: () => ({ message: "Please select a product status" }),
  }),
});

export async function addNewProductAction(
  currentState: NewProductFormState,
  formData: FormData,
): Promise<NewProductFormState> {
  try {
    await requireAdmin();
  } catch {
    return {
      success: false,
      message: "Unauthorized: Admin privileges required.",
    };
  }

  const rawData = {
    title: formData.get("title") as string,
    description: formData.get("description") as string,
    category: formData.get("category") as Category,
    price: Number(formData.get("price")),
    discountPercentage: Number(formData.get("discountPercentage")),
    stock: Number(formData.get("stock")),
    tags: (formData.getAll("tags") as string[]).map((tag) => tag as Tags),
    brand: formData.get("brand") as string,
    sku: formData.get("sku") as string,
    weight: Number(formData.get("weight")),
    dimensions: {
      width: Number(formData.get("dimensions_width")),
      height: Number(formData.get("dimensions_height")),
      depth: Number(formData.get("dimensions_depth")),
    },
    warrantyInformation: formData.get("warrantyInformation") as string,
    shippingInformation: formData.get("shippingInformation") as string,
    availabilityStatus: formData.get(
      "availabilityStatus",
    ) as AvailabilityStatus,
    minimumOrderQuantity: Number(formData.get("minimumOrderQuantity")),
    returnPolicy: formData.get("returnPolicy") as ReturnPolicy,
    status: formData.get("status") as Status,
  };

  const result = productSchema.safeParse(rawData);

  if (!result.success) {
    console.error("Failed parsing form data when adding a new product", result);
    return {
      success: false,
      message: "Please correct the form input",
      inputs: { ...rawData },
      errors: result.error.flatten().fieldErrors,
    };
  }

  // Check duplicate title BEFORE uploading images to Vercel Blob
  const existingProducts = await getProductsAction();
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

  const uploadedImages = blobResult.data?.images ?? [];
  const uploadedThumbnail = blobResult.data?.thumbnail ?? "";
  const finalImages =
    uploadedImages.length > 0
      ? uploadedImages
      : uploadedThumbnail
        ? [uploadedThumbnail]
        : [FALLBACK_PRODUCT_IMAGE];
  const finalThumbnail = uploadedThumbnail || finalImages[0];

  try {
    const stripe = await addProductStripe(result);

    await setDoc(doc(db, collections.products, id), {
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
      stripeProductId: stripe.stripeProductId,
      stripePriceId: stripe.stripePriceId,
      status: result.data.status,
    });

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
        meta: {
          createdAt: dateNow,
          updatedAt: dateNow,
          barcode: "",
          qrCode: "",
        },
      },
    };
  } catch (err) {
    console.error("Error adding a new product to Firebase", err);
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
  try {
    const querySnapshot = await getDocs(collection(db, "products"));
    const products = querySnapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      const rawImages = Array.isArray(data.images)
        ? data.images.filter(
            (img: unknown): img is string =>
              typeof img === "string" && img.trim().length > 0,
          )
        : [];
      const rawThumbnail =
        typeof data.thumbnail === "string" && data.thumbnail.trim().length > 0
          ? data.thumbnail
          : rawImages[0] ?? FALLBACK_PRODUCT_IMAGE;

      return {
        id: docSnap.id,
        title: data.title,
        description: data.description,
        category: data.category,
        price: Number(data.price ?? 0),
        discountPercentage: Number(data.discountPercentage ?? 0),
        stock: Number(data.stock ?? 0),
        tags: data.tags ?? [],
        brand: data.brand ?? "",
        sku: data.sku ?? "",
        weight: Number(data.weight ?? 0),
        dimensions: {
          width: Number(data.dimensions?.width ?? 0),
          height: Number(data.dimensions?.height ?? 0),
          depth: Number(data.dimensions?.depth ?? 0),
        },
        warrantyInformation: data.warrantyInformation ?? "",
        shippingInformation: data.shippingInformation ?? "",
        availabilityStatus:
          data.availabilityStatus ?? AvailabilityStatus.IN_STOCK,
        minimumOrderQuantity: Number(data.minimumOrderQuantity ?? 1),
        returnPolicy: data.returnPolicy ?? ReturnPolicy.NO_RETURN,
        images: rawImages.length > 0 ? rawImages : [rawThumbnail],
        thumbnail: rawThumbnail,
        rating: data.rating,
        reviews: data.reviews,
        meta: {
          createdAt: String(data.meta?.createdAt ?? "0"),
          updatedAt: String(data.meta?.updatedAt ?? "0"),
          barcode: String(data.meta?.barcode ?? ""),
          qrCode: String(data.meta?.qrCode ?? ""),
        },
        stripeProductId: data.stripeProductId,
        stripePriceId: data.stripePriceId,
        status: data.status ?? Status.standard,
      };
    });
    return products as Product[];
  } catch (error) {
    console.error("Error fetching products:", error);
    return [];
  }
}

export async function editProductAction(
  currentState: EditProductFormState | null,
  formData: FormData,
): Promise<EditProductFormState> {
  try {
    await requireAdmin();
  } catch {
    return {
      success: false,
      message: "Unauthorized: Admin privileges required.",
    };
  }

  const rawInputFields = {
    title: formData.get("title") as string,
    description: formData.get("description") as string,
    category: formData.get("category") as Category,
    price: Number(formData.get("price")),
    discountPercentage: Number(formData.get("discountPercentage")),
    stock: Number(formData.get("stock")),
    tags: (formData.getAll("tags") as string[]).map((tag) => tag as Tags),
    brand: formData.get("brand") as string,
    sku: formData.get("sku") as string,
    weight: Number(formData.get("weight")),
    dimensions: {
      width: Number(formData.get("dimensions_width")),
      height: Number(formData.get("dimensions_height")),
      depth: Number(formData.get("dimensions_depth")),
    },
    warrantyInformation: formData.get("warrantyInformation") as string,
    shippingInformation: formData.get("shippingInformation") as string,
    availabilityStatus: formData.get(
      "availabilityStatus",
    ) as AvailabilityStatus,
    minimumOrderQuantity: Number(formData.get("minimumOrderQuantity")),
    returnPolicy: formData.get("returnPolicy") as ReturnPolicy,
    status: formData.get("status") as Status,
  };

  const result = productSchema.safeParse(rawInputFields);
  if (!result.success) {
    return {
      success: false,
      message: "Please correct the form input",
      inputs: { ...rawInputFields },
      errors: result.error.flatten().fieldErrors,
    };
  }

  const productId = formData.get("productId") as string;
  if (!productId) {
    return {
      success: false,
      message: "Missing product ID",
      inputs: { ...rawInputFields },
    };
  }

  const productRef = doc(db, "products", productId);
  const productSnap = await getDoc(productRef);
  if (!productSnap.exists()) {
    return {
      success: false,
      message: "Product not found in database",
      inputs: { ...rawInputFields },
    };
  }

  // Prevent renaming a product to collide with another existing product's title
  const existingProducts = await getProductsAction();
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

  const existingData = productSnap.data();
  const existingImages: string[] = Array.isArray(existingData?.images)
    ? existingData.images
    : [];
  const existingThumbnail: string =
    typeof existingData?.thumbnail === "string" ? existingData.thumbnail : "";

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
        if (typeof oldImage === "string" && oldImage.startsWith("http")) {
          await vercelBlobDeleteAction(oldImage);
        }
      }
      imageUrls = blobResult.data.images;
    }

    if (thumbnailSelected && blobResult.data?.thumbnail) {
      if (existingThumbnail && existingThumbnail.startsWith("http")) {
        await vercelBlobDeleteAction(existingThumbnail);
      }
      thumbnailUrl = blobResult.data.thumbnail;
    }
  }

  const currentStripeProductId =
    (formData.get("stripeProductId") as string) ||
    existingData?.stripeProductId ||
    "";
  const currentStripePriceId =
    (formData.get("stripePriceId") as string) ||
    existingData?.stripePriceId ||
    "";

  const stripeResult = await updateProductStripe(
    currentStripeProductId,
    currentStripePriceId,
    result,
  );

  if (!stripeResult.success) {
    return {
      success: false,
      message: "Failed updating product pricing in Stripe",
      inputs: { ...rawInputFields },
    };
  }

  try {
    await updateDoc(productRef, {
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
        ...(existingData?.meta ?? {}),
        createdAt: String(
          existingData?.meta?.createdAt ?? Date.now().toString(),
        ),
        updatedAt: Date.now().toString(),
      },
      stripeProductId: stripeResult.updatedProductId || currentStripeProductId,
      stripePriceId: stripeResult.newPriceId || currentStripePriceId,
      status: result.data.status,
    });

    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${productId}`);
    revalidatePath("/admin/products");

    return {
      success: true,
      message: "The product is updated successfully",
    };
  } catch (error) {
    console.error("Error updating a product to Firebase", error);
    return {
      success: false,
      message: "Failed updating a product in the database",
      inputs: { ...rawInputFields },
    };
  }
}
