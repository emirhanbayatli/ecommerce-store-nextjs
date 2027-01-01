"use client";

import { useEffect, useState } from "react";
import Form from "next/form";
import Link from "next/link";
import Image from "next/image";
import { useForm } from "react-hook-form";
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

const inputClass =
  "my-1 mx-0.5 rounded-xl border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-2.5 text-gray-900 dark:text-zinc-100 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all";
const errorTextClass = "text-red-600 dark:text-red-400 text-sm mt-1";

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
          discountPercentage: state?.inputs?.discountPercentage,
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
          minimumOrderQuantity: state?.inputs?.minimumOrderQuantity,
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

  const handleImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      setSelectedImagePreviews(
        Array.from(files).map((file) => URL.createObjectURL(file)),
      );
    }
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedThumbnailPreview(URL.createObjectURL(file));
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

  return (
    <Form
      noValidate
      action={formAction}
      className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white dark:bg-zinc-900 p-4 md:p-8 rounded-xl shadow-md"
    >
      {isEdit && (
        <>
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

          <div className="flex flex-col col-span-2">
            <span className="font-bold mb-1">ID</span>
            <p className={`${inputClass} bg-gray-50 dark:bg-zinc-950`}>{productId}</p>
            <span className="font-bold mb-1">Stripe Product ID</span>
            <p className={`${inputClass} bg-gray-50 dark:bg-zinc-950`}>
              {product?.stripeProductId
                ? product.stripeProductId
                : "Not available"}
            </p>
            <span className="font-bold mb-1">Stripe Price ID</span>
            <p className={`${inputClass} bg-gray-50 dark:bg-zinc-950`}>
              {product?.stripePriceId
                ? product.stripePriceId
                : "Not available"}
            </p>
          </div>
        </>
      )}

      <div className="flex flex-col col-span-2">
        <label htmlFor="title" className="font-bold mb-1">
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
          aria-invalid={Boolean(errors.title || state?.errors?.title)}
          aria-describedby="title-error"
          className={inputClass}
        />
        {renderError("title", errors.title?.message as string, "title-error")}
      </div>

      <div className="flex flex-col col-span-2">
        <label htmlFor="description" className="font-bold mb-1">
          Description
        </label>
        <input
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
          type="text"
          id="description"
          name="description"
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

      <div className="flex flex-col col-span-2 md:col-span-1">
        <label htmlFor="category" className="font-bold mb-1">
          Category
        </label>
        <select
          {...register("category", {
            required: "Category is required",
            validate: (value) =>
              allCategories.includes(value) || "Please select a valid category",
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

      <div className="flex flex-col col-span-2 md:col-span-1">
        <label htmlFor="price" className="font-bold mb-1">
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
        {renderError("price", errors.price?.message as string, "price-error")}
      </div>

      <div className="flex flex-col col-span-2 md:col-span-1">
        <label htmlFor="discountPercentage" className="font-bold mb-1">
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

      <div className="flex flex-col col-span-2 md:col-span-1">
        <label htmlFor="stock" className="font-bold mb-1">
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
        {renderError("stock", errors.stock?.message as string, "stock-error")}
      </div>

      <fieldset className="flex flex-col col-span-2">
        <legend className="font-bold mb-2">Tags</legend>
        <div className="gap-2 grid lg:grid-cols-4 md:grid-cols-3 grid-cols-2">
          {allTags.map((tag) => (
            <label key={tag} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="tags"
                value={tag}
                defaultChecked={
                  isEdit
                    ? Boolean(product?.tags?.includes(tag as Tags))
                    : Boolean(state?.inputs?.tags?.includes(tag as Tags))
                }
                className="h-4 w-4 rounded border-gray-300 dark:border-zinc-700 text-blue-600 focus:ring-blue-500"
              />
              {tag}
            </label>
          ))}
        </div>
        {renderError("tags", errors.tags?.message as string, "tags-error")}
      </fieldset>

      <div className="flex flex-col col-span-2 md:col-span-1">
        <label htmlFor="brand" className="font-bold mb-1">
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
        {renderError("brand", errors.brand?.message as string, "brand-error")}
      </div>

      <div className="flex flex-col col-span-2 md:col-span-1">
        <label htmlFor="sku" className="font-bold mb-1">
          SKU
        </label>
        <input
          {...register("sku", {
            required: "SKU is required",
            minLength: { value: 1, message: "SKU must be at least 1 character" },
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

      <div className="flex flex-col col-span-2 md:col-span-1">
        <label htmlFor="weight" className="font-bold mb-1">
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

      <div className="flex flex-col col-span-2 md:col-span-1">
        <span className="font-bold mb-1">Dimensions</span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
            className={`${inputClass} w-full`}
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
            className={`${inputClass} w-full`}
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
            className={`${inputClass} w-full`}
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

      <div className="flex flex-col col-span-2 md:col-span-1">
        <label htmlFor="warrantyInformation" className="font-bold mb-1">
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

      <div className="flex flex-col col-span-2 md:col-span-1">
        <label htmlFor="shippingInformation" className="font-bold mb-1">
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

      <fieldset className="flex flex-col">
        <legend className="font-bold mb-1">Availability Status</legend>
        <div className="flex flex-wrap gap-3">
          {allAvailabilityStatus.map((availabilityStatus) => {
            const id = `availabilityStatus-${availabilityStatus}`;
            return (
              <label
                key={availabilityStatus}
                htmlFor={id}
                className="flex items-center gap-1.5 text-sm"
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
                  className="h-4 w-4 accent-blue-600"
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

      <div className="flex flex-col col-span-2 md:col-span-1">
        <label htmlFor="minimumOrderQuantity" className="font-bold mb-1">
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

      <fieldset className="flex flex-col col-span-2">
        <legend className="font-bold mb-1">Return Policy</legend>
        <div className="grid lg:grid-cols-4 md:grid-cols-3 grid-cols-1 gap-2">
          {allReturnPolicies.map((returnPolicy) => {
            const id = `returnPolicy-${returnPolicy}`;
            return (
              <label
                key={returnPolicy}
                htmlFor={id}
                className="flex items-center gap-1.5 text-sm"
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
                  className="h-4 w-4 accent-blue-600"
                />
                {returnPolicy}
              </label>
            );
          })}
        </div>
        {renderError("returnPolicy", errors.returnPolicy?.message as string)}
      </fieldset>

      <fieldset className="flex flex-col col-span-2 md:col-span-1">
        <legend className="font-bold mb-1">Product Status</legend>
        <div className="flex items-center flex-wrap gap-4">
          {allStatus.map((statusOption) => (
            <label
              key={statusOption}
              className="flex items-center gap-1.5 text-sm"
            >
              <input
                {...register("status")}
                type="radio"
                name="status"
                value={statusOption}
                className="h-4 w-4 accent-blue-600"
              />
              {statusOption}
            </label>
          ))}
        </div>
        {renderError("status", errors.status?.message as string)}
      </fieldset>

      <div className="flex flex-col col-span-2">
        <label htmlFor="images" className="font-bold mb-1">
          Images
        </label>
        <input
          accept=".jpeg, .jpg, .webp"
          type="file"
          multiple
          id="images"
          name="images"
          className={inputClass}
          onChange={handleImagesChange}
        />
        {renderError("images")}
        <div className="flex gap-5 flex-wrap">
          {imagePreviews.map((src, index) => (
            <Image
              key={`${src}-${index}`}
              src={src}
              alt={`Image Preview ${index + 1}`}
              width={128}
              height={128}
              unoptimized
              className="rounded shadow max-w-32 h-auto mt-4 object-cover"
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col col-span-2">
        <label htmlFor="thumbnail" className="font-bold mb-1">
          Thumbnail
        </label>
        <input
          accept=".jpeg, .jpg, .webp"
          type="file"
          id="thumbnail"
          name="thumbnail"
          className={inputClass}
          onChange={handleThumbnailChange}
        />
        {renderError("thumbnail")}
        {thumbnailPreview && (
          <div className="mt-4">
            <Image
              src={thumbnailPreview}
              alt="Thumbnail Preview"
              width={128}
              height={128}
              unoptimized
              className="rounded shadow max-w-32 h-auto object-cover"
            />
          </div>
        )}
      </div>

      <Button
        data-testid={isEdit ? "update-btn" : "create-btn"}
        label={isEdit ? "Update Product" : "Create Product"}
        type="submit"
        className="col-span-2 md:col-span-1"
      />
      <Link
        href="/admin/products"
        className="col-span-2 md:col-span-1 inline-flex items-center justify-center bg-gray-500 hover:bg-gray-600 font-bold py-2 px-4 rounded text-white text-center transition-colors"
      >
        Cancel
      </Link>
    </Form>
  );
}
