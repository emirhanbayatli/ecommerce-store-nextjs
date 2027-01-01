"use server";

import { CURRENCY, discountCalculation } from "@/utils/uiUtils";
import { stripe } from "@/utils/stripe";
import { requireAdmin } from "@/utils/serverAuth";
import { logger } from "@/utils/logger";

interface StripeProductInput {
  data: {
    title: string;
    description: string;
    price: number;
    discountPercentage: number;
  };
}

export async function toUnitAmountCents(
  price: number,
  discountPercentage: number,
): Promise<number> {
  const discounted = discountCalculation(price, discountPercentage);
  return Math.max(0, Math.round(discounted * 100));
}

export async function addProductStripe(result: StripeProductInput) {
  await requireAdmin();
  const unitAmount = await toUnitAmountCents(
    result.data.price,
    result.data.discountPercentage,
  );
  const product = await stripe.products.create({
    name: result.data.title,
    description: result.data.description,
  });
  const price = await stripe.prices.create({
    currency: CURRENCY,
    unit_amount: unitAmount,
    product: product.id,
  });
  return { stripeProductId: product.id, stripePriceId: price.id };
}

export async function updateProductStripe(
  stripeProductId: string,
  stripePriceId: string,
  result: StripeProductInput,
  previousUnitAmountCents?: number,
) {
  await requireAdmin();
  try {
    let targetProductId = stripeProductId;

    if (targetProductId) {
      const updatedProduct = await stripe.products.update(targetProductId, {
        name: result.data.title,
        description: result.data.description,
      });
      targetProductId = updatedProduct.id;
    } else {
      const createdProduct = await stripe.products.create({
        name: result.data.title,
        description: result.data.description,
      });
      targetProductId = createdProduct.id;
    }

    const newUnitAmount = await toUnitAmountCents(
      result.data.price,
      result.data.discountPercentage,
    );

    const shouldCreateNewPrice =
      !stripePriceId ||
      previousUnitAmountCents === undefined ||
      newUnitAmount !== previousUnitAmountCents;

    if (!shouldCreateNewPrice) {
      return {
        success: true,
        newPriceId: stripePriceId,
        updatedProductId: targetProductId,
      };
    }

    if (stripePriceId) {
      await stripe.prices.update(stripePriceId, {
        active: false,
      });
    }

    const newPrice = await stripe.prices.create({
      currency: CURRENCY,
      unit_amount: newUnitAmount,
      product: targetProductId,
    });

    return {
      success: true,
      newPriceId: newPrice.id,
      updatedProductId: targetProductId,
    };
  } catch (error) {
    logger.error("utilsStripe", "Failed updating Stripe product/price", error);
    return { success: false };
  }
}

export async function deleteProductStripe(
  stripeProductId: string,
  stripePriceId?: string,
) {
  await requireAdmin();
  try {
    if (stripePriceId) {
      await stripe.prices.update(stripePriceId, { active: false });
    }
    return await stripe.products.update(stripeProductId, {
      active: false,
    });
  } catch (error) {
    logger.error(
      "utilsStripe",
      `Failed archiving Stripe product ${stripeProductId}`,
      error,
    );
    return undefined;
  }
}
