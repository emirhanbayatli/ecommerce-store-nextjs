"use client";

import { useEffect, useState } from "react";
import Form from "next/form";
import Link from "next/link";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { UploadCloud } from "lucide-react";
import {
  allAvailabilityStatus,
  allCategories,
  allReturnPolicies,
  allStatus,
  allTags,
  Product,
  Status,
  Tags,
} from "@/types/types";
import type { ProductFormState } from "@/app/actions/admin/products";
import { Button } from "@/app/components/Button";

interface ProductFormProps {
  mode: "create" | "edit";
  productId?: string;
  product?: Product;
  state: ProductFormState;
  formAction: (formData: FormData) => void;
}

const MAX_FILE_BYTES = 4.5 * 1024 * 1024;
const MAX_TOTAL_BYTES = 18 * 1024 * 1024;

const inputClass =
  "w-full rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors";
const labelClass =
  "block text-sm font-semibold text-gray-800 dark:text-zinc-200 mb-1.5";
const sectionClass =
  "rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-xs space-y-5";
const sectionTitleClass =
  "text-base font-bold text-gray-900 dark:text-zinc-50 border-b border-gray-100 dark:border-zinc-800 pb-3";
const errorTextClass = "text-red-600 dark:text-red-400 text-xs mt-1 font-medium";

function formatFileSizeMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ProductForm({
  mode,
  productId,
  product,
  state,
  formAction,
}: ProductFormProps) {
  const isEdit = mode === "edit";

  const {
    register,
    formState: { errors },
  } = useForm({
    mode: "all",
    defaultValues: isEdit
      ? {
          title: product?.title ?? "",
          description: product?.description ?? "",
          category: product?.category ?? allCategories[0],
          price: product?.price,
          discountPercentage: product?.discountPercentage,
          stock: product?.stock,
          tags: product?.tags ?? [],
          brand: product?.brand ?? "",
          sku: product?.sku ?? "",
          weight: product?.weight,
          dimensions_width: product?.dimensions?.width,
          dimensions_height: product?.dimensions?.height,
          dimensions_depth: product?.dimensions?.depth,
          warrantyInformation: product?.warrantyInformation ?? "",
          shippingInformation: product?.shippingInformation ?? "",
          availabilityStatus:
            product?.availabilityStatus ?? allAvailabilityStatus[0],
          minimumOrderQuantity: product?.minimumOrderQuantity,
          returnPolicy: product?.returnPolicy ?? allReturnPolicies[0],
          status: product?.status ?? Status.standard,
        }
      : {
          title: state?.inputs?.title || "",
          description: state?.inputs?.description || "",
          category: state?.inputs?.category || allCategories[0],
          price: state?.inputs?.price,
          discountPercentage: state?.inputs?.discountPercentage ?? 0,
          stock: state?.inputs?.stock,
          tags: state?.inputs?.tags || [],
          brand: state?.inputs?.brand || "",
          sku: state?.inputs?.sku || "",
          weight: state?.inputs?.weight,
          dimensions_width: state?.inputs?.dimensions?.width,
          dimensions_height: state?.inputs?.dimensions?.height,
          dimensions_depth: state?.inputs?.dimensions?.depth,
          warrantyInformation: state?.inputs?.warrantyInformation || "",
          shippingInformation: state?.inputs?.shippingInformation || "",
          availabilityStatus:
            state?.inputs?.availabilityStatus || allAvailabilityStatus[0],
          minimumOrderQuantity: state?.inputs?.minimumOrderQuantity ?? 1,
          returnPolicy: state?.inputs?.returnPolicy || allReturnPolicies[0],
          status: state?.inputs?.status || Status.standard,
        },
  });

  const [selectedImagePreviews, setSelectedImagePreviews] = useState<
    string[] | null
  >(null);
  const [selectedThumbnailPreview, setSelectedThumbnailPreview] = useState<
    string | null
  >(null);
  const [imagesBytes, setImagesBytes] = useState(0);
  const [thumbnailBytes, setThumbnailBytes] = useState(0);
  const [mediaWarning, setMediaWarning] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      selectedImagePreviews?.forEach((url) => {
        if (url.startsWith("blob:")) URL.revokeObjectURL(url);
      });
    };
  }, [selectedImagePreviews]);

  useEffect(() => {
    return () => {
      if (selectedThumbnailPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(selectedThumbnailPreview);
      }
    };
  }, [selectedThumbnailPreview]);

  const imagePreviews = selectedImagePreviews ?? product?.images ?? [];
  const thumbnailPreview = selectedThumbnailPreview ?? product?.thumbnail ?? "";

  const validateSelectedFiles = (imgSize: number, thumbSize: number, oversizeFile: string | null) => {
    if (oversizeFile) {
      setMediaWarning(
        `${oversizeFile} exceeds the 4.5 MB per-image limit. Please compress or choose a smaller file.`,
      );
      return;
    }
    if (imgSize + thumbSize > MAX_TOTAL_BYTES) {
      setMediaWarning(
        `Total upload size (${formatFileSizeMb(imgSize + thumbSize)}) exceeds the 18 MB limit. Please upload fewer or smaller images.`,
      );
      return;
    }
    setMediaWarning(null);
  };

  const handleImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    const total = files.reduce((sum, f) => sum + f.size, 0);
    const oversize = files.find((f) => f.size > MAX_FILE_BYTES)?.name ?? null;
    setImagesBytes(total);
    validateSelectedFiles(total, thumbnailBytes, oversize);
    setSelectedImagePreviews(files.map((file) => URL.createObjectURL(file)));
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const oversize = file.size > MAX_FILE_BYTES ? file.name : null;
      setThumbnailBytes(file.size);
      validateSelectedFiles(imagesBytes, file.size, oversize);
      setSelectedThumbnailPreview(URL.createObjectURL(file));
    } else {
      setThumbnailBytes(0);
      validateSelectedFiles(imagesBytes, 0, null);
      setSelectedThumbnailPreview(null);
    }
  };

  const renderError = (
    field: keyof Product,
    clientMessage?: string,
    id?: string,
  ) => {
    const serverError = state?.errors?.[field];
    const hasServer = Boolean(serverError && serverError.length > 0);
    if (!hasServer && !clientMessage) return null;
    return (
      <div id={id} role="alert">
        {hasServer && (
          <p className={errorTextClass}>{serverError?.join(", ")}</p>
        )}
        {clientMessage && <p className={errorTextClass}>{clientMessage}</p>}
      </div>
    );
  };

  const totalUploadBytes = imagesBytes + thumbnailBytes;

  return (
    <Form noValidate action={formAction} className="space-y-6">
      {isEdit && (
        <section className={sectionClass}>
          <h2 className={sectionTitleClass}>System Identifiers</h2>
          <input
            type="hidden"
            name="stripeProductId"
            value={product?.stripeProductId || ""}
          />
          <input
            type="hidden"
            name="stripePriceId"
            value={product?.stripePriceId || ""}
          />
          <input type="hidden" name="productId" value={productId || ""} />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <span className={labelClass}>ID</span>
              <p className={`${inputClass} font-mono break-all opacity-80`}>
                {productId}
              </p>
            </div>
            <div>
              <span className={labelClass}>Stripe Product ID</span>
              <p className={`${inputClass} font-mono break-all opacity-80`}>
                {product?.stripeProductId || "Not available"}
              </p>
            </div>
            <div>
              <span className={labelClass}>Stripe Price ID</span>
              <p className={`${inputClass} font-mono break-all opacity-80`}>
                {product?.stripePriceId || "Not available"}
              </p>
            </div>
          </div>
        </section>
      )}

      <section className={sectionClass}>
        <h2 className={sectionTitleClass}>Basic Information</h2>

        <div>
          <label htmlFor="title" className={labelClass}>
            Title
          </label>
          <input
            {...register("title", {
              required: "Title is required",
              minLength: {
                value: 3,
                message: "Title must be at least 3 characters long",
              },
              maxLength: {
                value: 100,
                message: "Title must not exceed 100 characters",
              },
            })}
            data-testid="title"
            type="text"
            id="title"
            name="title"
            placeholder="e.g. Apple AirPods Pro (2nd Gen)"
            aria-invalid={Boolean(errors.title || state?.errors?.title)}
            aria-describedby="title-error"
            className={inputClass}
          />
          {renderError("title", errors.title?.message as string, "title-error")}
        </div>

        <div>
          <label htmlFor="description" className={labelClass}>
            Description
          </label>
          <textarea
            {...register("description", {
              required: "Description is required",
              minLength: {
                value: 50,
                message: "Description must be at least 50 characters long",
              },
              maxLength: {
                value: 500,
                message: "Description must not exceed 500 characters",
              },
            })}
            rows={4}
            id="description"
            name="description"
            placeholder="Describe key features, materials, and benefits (50-500 characters)..."
            aria-invalid={Boolean(
              errors.description || state?.errors?.description,
            )}
            aria-describedby="description-error"
            className={inputClass}
          />
          {renderError(
            "description",
            errors.description?.message as string,
            "description-error",
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="category" className={labelClass}>
              Category
            </label>
            <select
              {...register("category", {
                required: "Category is required",
                validate: (value) =>
                  allCategories.includes(value) ||
                  "Please select a valid category",
              })}
              id="category"
              name="category"
              aria-invalid={Boolean(errors.category || state?.errors?.category)}
              aria-describedby="category-error"
              className={inputClass}
            >
              {allCategories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            {renderError(
              "category",
              errors.category?.message as string,
              "category-error",
            )}
          </div>

          <div>
            <label htmlFor="brand" className={labelClass}>
              Brand
            </label>
            <input
              {...register("brand", {
                required: "Brand is required",
                minLength: {
                  value: 2,
                  message: "Brand must be at least 2 characters",
                },
                maxLength: {
                  value: 50,
                  message: "Brand must not exceed 50 characters",
                },
              })}
              type="text"
              id="brand"
              name="brand"
              aria-invalid={Boolean(errors.brand || state?.errors?.brand)}
              aria-describedby="brand-error"
              className={inputClass}
            />
            {renderError(
              "brand",
              errors.brand?.message as string,
              "brand-error",
            )}
          </div>

          <div>
            <label htmlFor="sku" className={labelClass}>
              SKU
            </label>
            <input
              {...register("sku", {
                required: "SKU is required",
                minLength: {
                  value: 1,
                  message: "SKU must be at least 1 character",
                },
                maxLength: {
                  value: 100,
                  message: "SKU must not exceed 100 characters",
                },
              })}
              type="text"
              id="sku"
              name="sku"
              aria-invalid={Boolean(errors.sku || state?.errors?.sku)}
              aria-describedby="sku-error"
              className={inputClass}
            />
            {renderError("sku", errors.sku?.message as string, "sku-error")}
          </div>
        </div>

        <fieldset>
          <legend className={labelClass}>Product Status</legend>
          <div className="flex items-center flex-wrap gap-3">
            {allStatus.map((statusOption) => (
              <label
                key={statusOption}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3.5 py-2 text-sm text-gray-800 dark:text-zinc-200 cursor-pointer"
              >
                <input
                  {...register("status")}
                  type="radio"
                  name="status"
                  value={statusOption}
                  className="h-4 w-4 accent-indigo-600"
                />
                {statusOption}
              </label>
            ))}
          </div>
          {renderError("status", errors.status?.message as string)}
        </fieldset>
      </section>

      <section className={sectionClass}>
        <h2 className={sectionTitleClass}>Pricing &amp; Inventory</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="price" className={labelClass}>
              Price
            </label>
            <input
              {...register("price", {
                required: "Price is required",
                min: {
                  value: 0,
                  message: "Price must be zero or a positive number",
                },
                max: {
                  value: 9999999999,
                  message: "Price cannot exceed 9,999,999,999",
                },
                valueAsNumber: true,
              })}
              type="number"
              step="0.01"
              id="price"
              name="price"
              aria-invalid={Boolean(errors.price || state?.errors?.price)}
              aria-describedby="price-error"
              className={inputClass}
            />
            {renderError(
              "price",
              errors.price?.message as string,
              "price-error",
            )}
          </div>

          <div>
            <label htmlFor="discountPercentage" className={labelClass}>
              Discount Percentage
            </label>
            <input
              {...register("discountPercentage", {
                required: "Discount Percentage is required",
                min: { value: 0, message: "Discount must be at least 0%" },
                max: { value: 100, message: "Discount cannot exceed 100%" },
                valueAsNumber: true,
              })}
              type="number"
              step="0.01"
              id="discountPercentage"
              name="discountPercentage"
              aria-invalid={Boolean(
                errors.discountPercentage || state?.errors?.discountPercentage,
              )}
              aria-describedby="discount-error"
              className={inputClass}
            />
            {renderError(
              "discountPercentage",
              errors.discountPercentage?.message as string,
              "discount-error",
            )}
          </div>

          <div>
            <label htmlFor="stock" className={labelClass}>
              Stock
            </label>
            <input
              {...register("stock", {
                required: "Stock is required",
                min: {
                  value: 0,
                  message: "Stock must be zero or a positive number",
                },
                max: {
                  value: 9999999999,
                  message: "Stock cannot exceed 9,999,999,999",
                },
                valueAsNumber: true,
              })}
              type="number"
              step="1"
              id="stock"
              name="stock"
              aria-invalid={Boolean(errors.stock || state?.errors?.stock)}
              aria-describedby="stock-error"
              className={inputClass}
            />
            {renderError(
              "stock",
              errors.stock?.message as string,
              "stock-error",
            )}
          </div>

          <div>
            <label htmlFor="minimumOrderQuantity" className={labelClass}>
              Minimum Order Quantity
            </label>
            <input
              {...register("minimumOrderQuantity", {
                required: "Minimum order quantity is required",
                min: { value: 1, message: "Minimum order must be at least 1" },
                max: {
                  value: 9999999999,
                  message: "Minimum order cannot exceed 9,999,999,999",
                },
                valueAsNumber: true,
              })}
              type="number"
              step="1"
              id="minimumOrderQuantity"
              name="minimumOrderQuantity"
              className={inputClass}
            />
            {renderError(
              "minimumOrderQuantity",
              errors.minimumOrderQuantity?.message as string,
            )}
          </div>
        </div>

        <fieldset>
          <legend className={labelClass}>Availability Status</legend>
          <div className="flex flex-wrap gap-3">
            {allAvailabilityStatus.map((availabilityStatus) => {
              const id = `availabilityStatus-${availabilityStatus}`;
              return (
                <label
                  key={availabilityStatus}
                  htmlFor={id}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3.5 py-2 text-sm text-gray-800 dark:text-zinc-200 cursor-pointer"
                >
                  <input
                    {...register("availabilityStatus", {
                      required: "Availability status is required",
                      validate: (value) =>
                        allAvailabilityStatus.includes(value) ||
                        "Please choose an availability status",
                    })}
                    id={id}
                    type="radio"
                    name="availabilityStatus"
                    value={availabilityStatus}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  {availabilityStatus}
                </label>
              );
            })}
          </div>
          {renderError(
            "availabilityStatus",
            errors.availabilityStatus?.message as string,
          )}
        </fieldset>
      </section>

      <section className={sectionClass}>
        <h2 className={sectionTitleClass}>Specifications &amp; Shipping</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="weight" className={labelClass}>
              Weight
            </label>
            <input
              {...register("weight", {
                required: "Weight is required",
                min: {
                  value: 0,
                  message: "Weight must be zero or a positive number",
                },
                max: {
                  value: 9999999999,
                  message: "Weight cannot exceed 9,999,999,999 grams",
                },
                valueAsNumber: true,
              })}
              type="number"
              step="0.01"
              id="weight"
              name="weight"
              aria-invalid={Boolean(errors.weight || state?.errors?.weight)}
              aria-describedby="weight-error"
              className={inputClass}
            />
            {renderError(
              "weight",
              errors.weight?.message as string,
              "weight-error",
            )}
          </div>

          <div>
            <span className={labelClass}>Dimensions</span>
            <div className="grid grid-cols-3 gap-2">
              <input
                {...register("dimensions_width", {
                  required: "Width is required",
                  min: { value: 0, message: "Width must be zero or positive" },
                  max: { value: 999999, message: "Width cannot exceed 999999 cm" },
                  valueAsNumber: true,
                })}
                type="number"
                step="0.01"
                id="width"
                name="dimensions_width"
                placeholder="Width"
                aria-label="Width"
                className={inputClass}
              />
              <input
                {...register("dimensions_height", {
                  required: "Height is required",
                  min: { value: 0, message: "Height must be zero or positive" },
                  max: { value: 999999, message: "Height cannot exceed 999999 cm" },
                  valueAsNumber: true,
                })}
                type="number"
                step="0.01"
                id="height"
                name="dimensions_height"
                placeholder="Height"
                aria-label="Height"
                className={inputClass}
              />
              <input
                {...register("dimensions_depth", {
                  required: "Depth is required",
                  min: { value: 0, message: "Depth must be zero or positive" },
                  max: { value: 999999, message: "Depth cannot exceed 999999 cm" },
                  valueAsNumber: true,
                })}
                type="number"
                step="0.01"
                id="depth"
                name="dimensions_depth"
                placeholder="Depth"
                aria-label="Depth"
                className={inputClass}
              />
            </div>
            {renderError("dimensions", undefined, "dimensions-error")}
            {errors.dimensions_width?.message && (
              <p className={errorTextClass}>
                {errors.dimensions_width.message as string}
              </p>
            )}
            {errors.dimensions_height?.message && (
              <p className={errorTextClass}>
                {errors.dimensions_height.message as string}
              </p>
            )}
            {errors.dimensions_depth?.message && (
              <p className={errorTextClass}>
                {errors.dimensions_depth.message as string}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="warrantyInformation" className={labelClass}>
              Warranty Information
            </label>
            <input
              {...register("warrantyInformation", {
                required: "Warranty information is required",
                minLength: {
                  value: 1,
                  message: "Warranty information must be at least 1 character",
                },
                maxLength: {
                  value: 500,
                  message: "Warranty information must not exceed 500 characters",
                },
              })}
              type="text"
              id="warrantyInformation"
              name="warrantyInformation"
              className={inputClass}
            />
            {renderError(
              "warrantyInformation",
              errors.warrantyInformation?.message as string,
            )}
          </div>

          <div>
            <label htmlFor="shippingInformation" className={labelClass}>
              Shipping Information
            </label>
            <input
              {...register("shippingInformation", {
                required: "Shipping information is required",
                minLength: {
                  value: 1,
                  message: "Shipping information must be at least 1 character",
                },
                maxLength: {
                  value: 500,
                  message: "Shipping information must not exceed 500 characters",
                },
              })}
              type="text"
              id="shippingInformation"
              name="shippingInformation"
              className={inputClass}
            />
            {renderError(
              "shippingInformation",
              errors.shippingInformation?.message as string,
            )}
          </div>
        </div>

        <fieldset>
          <legend className={labelClass}>Return Policy</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {allReturnPolicies.map((returnPolicy) => {
              const id = `returnPolicy-${returnPolicy}`;
              return (
                <label
                  key={returnPolicy}
                  htmlFor={id}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3 py-2 text-xs sm:text-sm text-gray-800 dark:text-zinc-200 cursor-pointer"
                >
                  <input
                    {...register("returnPolicy", {
                      required: "Return policy is required",
                      validate: (value) =>
                        allReturnPolicies.includes(value) ||
                        "Please select a return policy",
                    })}
                    id={id}
                    type="radio"
                    name="returnPolicy"
                    value={returnPolicy}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  {returnPolicy}
                </label>
              );
            })}
          </div>
          {renderError("returnPolicy", errors.returnPolicy?.message as string)}
        </fieldset>

        <fieldset>
          <legend className={labelClass}>Tags</legend>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {allTags.map((tag) => (
              <label
                key={tag}
                className="flex items-center gap-2 rounded-lg border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-950 px-2.5 py-1.5 text-xs sm:text-sm text-gray-700 dark:text-zinc-300 cursor-pointer"
              >
                <input
                  type="checkbox"
                  name="tags"
                  value={tag}
                  defaultChecked={
                    isEdit
                      ? Boolean(product?.tags?.includes(tag as Tags))
                      : Boolean(state?.inputs?.tags?.includes(tag as Tags))
                  }
                  className="h-4 w-4 rounded border-gray-300 dark:border-zinc-700 text-indigo-600 focus:ring-indigo-500"
                />
                {tag}
              </label>
            ))}
          </div>
          {renderError("tags", errors.tags?.message as string, "tags-error")}
        </fieldset>
      </section>

      <section className={sectionClass}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 dark:border-zinc-800 pb-3">
          <h2 className="text-base font-bold text-gray-900 dark:text-zinc-50 flex items-center gap-2">
            <UploadCloud
              size={18}
              className="text-indigo-600 dark:text-indigo-400"
              aria-hidden="true"
            />
            Product Media
          </h2>
          {totalUploadBytes > 0 && (
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                totalUploadBytes > MAX_TOTAL_BYTES
                  ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                  : "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
              }`}
            >
              Total: {formatFileSizeMb(totalUploadBytes)} / 18 MB
            </span>
          )}
        </div>

        {mediaWarning && (
          <p
            role="alert"
            className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 text-sm text-amber-900 dark:text-amber-200"
          >
            {mediaWarning}
          </p>
        )}

        <div>
          <label htmlFor="images" className={labelClass}>
            Images
          </label>
          <input
            accept=".png, .jpeg, .jpg, .webp"
            type="file"
            multiple
            id="images"
            name="images"
            className={inputClass}
            onChange={handleImagesChange}
          />
          <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">
            Accepted formats: PNG, JPG, JPEG, WEBP (max 4.5 MB each).
          </p>
          {renderError("images")}
          {imagePreviews.length > 0 && (
            <div className="flex gap-3 flex-wrap mt-4">
              {imagePreviews.map((src, index) => (
                <div
                  key={`${src}-${index}`}
                  className="relative h-24 w-24 overflow-hidden rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950"
                >
                  <Image
                    src={src}
                    alt={`Image Preview ${index + 1}`}
                    fill
                    unoptimized
                    className="object-contain p-1.5"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="thumbnail" className={labelClass}>
            Thumbnail
          </label>
          <input
            accept=".png, .jpeg, .jpg, .webp"
            type="file"
            id="thumbnail"
            name="thumbnail"
            className={inputClass}
            onChange={handleThumbnailChange}
          />
          {renderError("thumbnail")}
          {thumbnailPreview && (
            <div className="relative mt-4 h-24 w-24 overflow-hidden rounded-xl border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950">
              <Image
                src={thumbnailPreview}
                alt="Thumbnail Preview"
                fill
                unoptimized
                className="object-contain p-1.5"
              />
            </div>
          )}
        </div>
      </section>

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
        <Link
          href="/admin/products"
          className="inline-flex items-center justify-center rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-gray-100 dark:hover:bg-zinc-800 px-6 py-2.5 text-sm font-semibold text-gray-700 dark:text-zinc-200 transition-colors"
        >
          Cancel
        </Link>
        <Button
          data-testid={isEdit ? "update-btn" : "create-btn"}
          label={isEdit ? "Update Product" : "Create Product"}
          type="submit"
          disabled={Boolean(mediaWarning)}
          className="px-6 py-2.5"
        />
      </div>
    </Form>
  );
}
