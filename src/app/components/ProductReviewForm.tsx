"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { submitProductReviewAction } from "@/app/actions/products/reviews";
import { useAuthContext } from "../AuthContextProvider";
import { useLocaleContext } from "../LocaleContextProvider";

export function ProductReviewForm({ productId }: { productId: string }) {
  const router = useRouter();
  const { user, loading } = useAuthContext();
  const { t } = useLocaleContext();
  const [rating, setRating] = useState(5);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return null;
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 text-center">
        <p className="text-sm text-gray-600 dark:text-zinc-400">
          Have you used this product?{" "}
          <Link
            href={`/user/signIn?redirect=/products/${productId}`}
            className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            {t("product.signInToReview")}
          </Link>
          .
        </p>
      </div>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (comment.trim().length < 5) {
      toast.error("Review must be at least 5 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitProductReviewAction(productId, {
        rating,
        comment,
      });
      if (result.success) {
        toast.success(result.message);
        setComment("");
        setRating(5);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const activeStar = hovered || rating;

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm space-y-4"
    >
      <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">
        {t("product.writeReview")}
      </h3>

      <div>
        <span className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2">
          {t("product.yourRating")}
        </span>
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`Rate ${value} out of 5 stars`}
              onMouseEnter={() => setHovered(value)}
              onMouseLeave={() => setHovered(0)}
              onClick={() => setRating(value)}
              className="p-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
            >
              <Star
                size={24}
                className={
                  value <= activeStar
                    ? "fill-amber-400 text-amber-400"
                    : "text-gray-300 dark:text-zinc-600"
                }
                aria-hidden="true"
              />
            </button>
          ))}
          <span className="ml-2 text-sm font-medium text-gray-600 dark:text-zinc-400">
            {rating}/5
          </span>
        </div>
      </div>

      <div>
        <label
          htmlFor={`review-comment-${productId}`}
          className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-2"
        >
          {t("product.yourExperience")}
        </label>
        <textarea
          id={`review-comment-${productId}`}
          rows={4}
          maxLength={1000}
          required
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share what you liked or disliked about this product..."
          className="w-full rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <p className="mt-1 text-right text-xs text-gray-400 dark:text-zinc-500">
          {comment.length}/1000
        </p>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center justify-center rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 px-5 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
      >
        {submitting ? t("product.submitting") : t("product.submitReview")}
      </button>
    </form>
  );
}
