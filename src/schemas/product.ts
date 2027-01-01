import { z } from "zod";
import {
  AvailabilityStatus,
  Category,
  ReturnPolicy,
  Status,
  Tags,
} from "@/types/types";

export const productSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters long")
    .max(100, "Title must not exceed 100 characters"),
  description: z
    .string()
    .trim()
    .min(50, "Description must be at least 50 characters long")
    .max(500, "Description must not exceed 500 characters"),
  category: z.nativeEnum(Category, {
    errorMap: () => ({ message: "Please select a valid category" }),
  }),
  price: z
    .number({ invalid_type_error: "Price must be a valid number" })
    .min(0, "Price must be zero or a positive number")
    .max(9999999999, "Price cannot exceed 9,999,999,999"),
  discountPercentage: z
    .number({ invalid_type_error: "Discount must be a valid number" })
    .min(0, "Discount must be at least 0%")
    .max(100, "Discount cannot exceed 100%"),
  stock: z
    .number({ invalid_type_error: "Stock must be a valid number" })
    .int("Stock must be a whole number")
    .min(0, "Stock must be zero or a positive number")
    .max(9999999999, "Stock cannot exceed 9,999,999,999"),
  tags: z.array(z.nativeEnum(Tags), {
    errorMap: () => ({ message: "Please select valid tags" }),
  }),
  brand: z
    .string()
    .trim()
    .min(2, "Brand must be at least 2 characters")
    .max(50, "Brand must not exceed 50 characters"),
  sku: z
    .string()
    .trim()
    .min(1, "SKU is required")
    .max(100, "SKU must not exceed 100 characters"),
  weight: z
    .number({ invalid_type_error: "Weight must be a valid number" })
    .min(0, "Weight must be zero or a positive number")
    .max(9999999999, "Weight cannot exceed 9,999,999,999 grams"),
  dimensions: z.object({
    width: z
      .number({ invalid_type_error: "Width must be a valid number" })
      .min(0, "Width must be zero or positive")
      .max(999999, "Width cannot exceed 999999 cm"),
    height: z
      .number({ invalid_type_error: "Height must be a valid number" })
      .min(0, "Height must be zero or positive")
      .max(999999, "Height cannot exceed 999999 cm"),
    depth: z
      .number({ invalid_type_error: "Depth must be a valid number" })
      .min(0, "Depth must be zero or positive")
      .max(999999, "Depth cannot exceed 999999 cm"),
  }),
  warrantyInformation: z
    .string()
    .trim()
    .min(1, "Warranty information is required")
    .max(500, "Warranty information must not exceed 500 characters"),
  shippingInformation: z
    .string()
    .trim()
    .min(1, "Shipping information is required")
    .max(500, "Shipping information must not exceed 500 characters"),
  availabilityStatus: z.nativeEnum(AvailabilityStatus, {
    errorMap: () => ({ message: "Please choose an availability status" }),
  }),
  minimumOrderQuantity: z
    .number({ invalid_type_error: "Minimum order must be a valid number" })
    .int("Minimum order must be a whole number")
    .min(1, "Minimum order must be at least 1")
    .max(9999999999, "Minimum order cannot exceed 9,999,999,999"),
  returnPolicy: z.nativeEnum(ReturnPolicy, {
    errorMap: () => ({ message: "Please select a return policy" }),
  }),
  status: z.nativeEnum(Status, {
    errorMap: () => ({ message: "Please select a product status" }),
  }),
});

export type ValidatedProductInput = z.infer<typeof productSchema>;

export function parseProductFormData(formData: FormData) {
  return {
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    category: formData.get("category") as Category,
    price: Number(formData.get("price")),
    discountPercentage: Number(formData.get("discountPercentage")),
    stock: Number(formData.get("stock")),
    tags: formData.getAll("tags").map((tag) => String(tag) as Tags),
    brand: String(formData.get("brand") ?? ""),
    sku: String(formData.get("sku") ?? ""),
    weight: Number(formData.get("weight")),
    dimensions: {
      width: Number(formData.get("dimensions_width")),
      height: Number(formData.get("dimensions_height")),
      depth: Number(formData.get("dimensions_depth")),
    },
    warrantyInformation: String(formData.get("warrantyInformation") ?? ""),
    shippingInformation: String(formData.get("shippingInformation") ?? ""),
    availabilityStatus: formData.get(
      "availabilityStatus",
    ) as AvailabilityStatus,
    minimumOrderQuantity: Number(formData.get("minimumOrderQuantity")),
    returnPolicy: formData.get("returnPolicy") as ReturnPolicy,
    status: formData.get("status") as Status,
  };
}
