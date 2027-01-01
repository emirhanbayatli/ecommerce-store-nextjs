"use server";

import { z } from "zod";
import { stripe } from "@/utils/stripe";
import { CURRENCY } from "@/utils/uiUtils";
import { requireAdmin } from "@/utils/serverAuth";
import { logger } from "@/utils/logger";

export interface AdminCouponRecord {
  id: string;
  code: string;
  active: boolean;
  percentOff: number | null;
  amountOff: number | null;
  currency: string | null;
  timesRedeemed: number;
  maxRedemptions: number | null;
  expiresAtIso: string | null;
}

const createCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{3,30}$/, "Code must be 3-30 alphanumeric characters."),
  discountType: z.enum(["percent", "amount"]),
  value: z.number().positive("Discount value must be greater than zero."),
  maxRedemptions: z.number().int().positive().optional(),
  expiresAt: z.string().optional(),
});

export async function listPromotionCodesAction(): Promise<AdminCouponRecord[]> {
  await requireAdmin();
  try {
    const result = await stripe.promotionCodes.list({
      limit: 50,
      expand: ["data.coupon"],
    });
    return result.data.map((promo) => ({
      id: promo.id,
      code: promo.code,
      active: promo.active,
      percentOff: promo.coupon?.percent_off ?? null,
      amountOff:
        promo.coupon?.amount_off !== null &&
        promo.coupon?.amount_off !== undefined
          ? promo.coupon.amount_off / 100
          : null,
      currency: promo.coupon?.currency ?? null,
      timesRedeemed: promo.times_redeemed,
      maxRedemptions: promo.max_redemptions ?? null,
      expiresAtIso: promo.expires_at
        ? new Date(promo.expires_at * 1000).toISOString()
        : null,
    }));
  } catch (error) {
    logger.error("coupons", "Failed to list Stripe promotion codes", error);
    throw new Error("Unable to load promotion codes from Stripe.");
  }
}

export async function createPromotionCodeAction(input: {
  code: string;
  discountType: "percent" | "amount";
  value: number;
  maxRedemptions?: number;
  expiresAt?: string;
}): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  const parsed = createCouponSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid coupon input.",
    };
  }

  if (parsed.data.discountType === "percent" && parsed.data.value > 100) {
    return {
      success: false,
      message: "Percentage discount cannot exceed 100%.",
    };
  }

  try {
    const coupon = await stripe.coupons.create(
      parsed.data.discountType === "percent"
        ? {
            percent_off: parsed.data.value,
            duration: "once",
            name: parsed.data.code,
          }
        : {
            amount_off: Math.round(parsed.data.value * 100),
            currency: CURRENCY,
            duration: "once",
            name: parsed.data.code,
          },
    );

    let expiresAtUnix: number | undefined;
    if (parsed.data.expiresAt) {
      const parsedDate = new Date(parsed.data.expiresAt);
      if (!Number.isNaN(parsedDate.getTime()) && parsedDate.getTime() > Date.now()) {
        expiresAtUnix = Math.floor(parsedDate.getTime() / 1000);
      }
    }

    await stripe.promotionCodes.create({
      coupon: coupon.id,
      code: parsed.data.code,
      max_redemptions: parsed.data.maxRedemptions,
      expires_at: expiresAtUnix,
    });

    return {
      success: true,
      message: `Promotion code ${parsed.data.code} created.`,
    };
  } catch (error) {
    logger.error("coupons", "Failed to create Stripe promotion code", error);
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to create promotion code.",
    };
  }
}

export async function togglePromotionCodeAction(
  promoId: string,
  active: boolean,
): Promise<{ success: boolean; message: string }> {
  await requireAdmin();
  try {
    await stripe.promotionCodes.update(promoId, { active });
    return {
      success: true,
      message: active ? "Promotion code activated." : "Promotion code paused.",
    };
  } catch (error) {
    logger.error("coupons", "Failed to update promotion code status", error);
    return {
      success: false,
      message: "Unable to update promotion code status.",
    };
  }
}
