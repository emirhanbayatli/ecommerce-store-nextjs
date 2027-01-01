"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { getAdminDb } from "@/lib/server/firebaseAdmin";
import { PRODUCTS_CACHE_TAG } from "@/lib/server/productsData";
import { checkRateLimit } from "@/lib/server/rateLimit";
import { getSessionUser } from "@/utils/serverAuth";
import { logger } from "@/utils/logger";
import { Review } from "@/types/types";

const reviewSchema = z.object({
  rating: z
    .number()
    .int()
    .min(1, "Please select a rating between 1 and 5.")
    .max(5, "Please select a rating between 1 and 5."),
  comment: z
    .string()
    .trim()
    .min(5, "Review must be at least 5 characters.")
    .max(1000, "Review must be 1000 characters or fewer."),
});

export interface SubmitReviewResult {
  success: boolean;
  message: string;
}

export async function submitProductReviewAction(
  productId: string,
  input: { rating: number; comment: string },
): Promise<SubmitReviewResult> {
  const cleanProductId = typeof productId === "string" ? productId.trim() : "";
  if (!cleanProductId) {
    return { success: false, message: "Invalid product." };
  }

  const sessionUser = await getSessionUser();
  if (!sessionUser || !sessionUser.email) {
    return {
      success: false,
      message: "Please sign in to leave a review.",
    };
  }

  const rate = checkRateLimit(`review:${sessionUser.uid}`, 5, 60 * 1000);
  if (!rate.allowed) {
    return {
      success: false,
      message: `Too many review submissions. Try again in ${rate.retryAfterSeconds}s.`,
    };
  }

  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid review input.";
    return { success: false, message: firstIssue };
  }

  try {
    const db = getAdminDb();
    const productRef = db.collection("products").doc(cleanProductId);
    const reviewerEmail = sessionUser.email.toLowerCase();
    let reviewerName = sessionUser.email.split("@")[0] || "Customer";

    try {
      const userSnap = await db.collection("users").doc(sessionUser.uid).get();
      if (userSnap.exists) {
        const userData = userSnap.data() ?? {};
        const storedFullName =
          typeof userData.fullName === "string" ? userData.fullName.trim() : "";
        const combined = [userData.firstName, userData.lastName]
          .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
          .join(" ")
          .trim();
        if (storedFullName || combined) {
          reviewerName = storedFullName || combined;
        }
      }
    } catch (error) {
      logger.warn(
        "reviews",
        `Unable to resolve full name for user ${sessionUser.uid}`,
        error,
      );
    }

    const updated = await db.runTransaction(async (tx) => {
      const snap = await tx.get(productRef);
      if (!snap.exists) {
        return false;
      }

      const data = snap.data() ?? {};
      const existingReviews = Array.isArray(data.reviews)
        ? (data.reviews as Review[])
        : [];

      const nextReview: Review = {
        rating: parsed.data.rating,
        comment: parsed.data.comment,
        date: new Date().toISOString(),
        reviewerName,
        reviewerEmail,
      };

      const filtered = existingReviews.filter(
        (r) => String(r.reviewerEmail ?? "").toLowerCase() !== reviewerEmail,
      );
      const nextReviews = [nextReview, ...filtered];
      const totalScore = nextReviews.reduce(
        (sum, r) => sum + Number(r.rating ?? 0),
        0,
      );
      const avgRating =
        nextReviews.length > 0
          ? Math.round((totalScore / nextReviews.length) * 100) / 100
          : 0;

      tx.update(productRef, {
        reviews: nextReviews,
        rating: avgRating,
      });

      return true;
    });

    if (!updated) {
      return { success: false, message: "Product not found." };
    }

    revalidateTag(PRODUCTS_CACHE_TAG, { expire: 0 });
    revalidatePath(`/products/${cleanProductId}`);

    return {
      success: true,
      message: "Your review has been submitted.",
    };
  } catch (error) {
    logger.error("reviews", `Failed to submit review for ${cleanProductId}`, error);
    return {
      success: false,
      message: "Unable to save your review right now.",
    };
  }
}
