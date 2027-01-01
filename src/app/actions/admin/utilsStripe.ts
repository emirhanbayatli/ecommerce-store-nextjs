"use server";

import { CURRENCY, discountCalculation } from "@/utils/uiUtils";
import { stripe } from "@/utils/stripe";
import { requireAdmin } from "@/utils/serverAuth";

interface StripeProductInput {
  data: {
    title: string;
    description: string;
    price: number;
    discountPercentage: number;
  };
}

function toUnitAmountCents(price: number, discountPercentage: number): number {
  const discounted = discountCalculation(price, discountPercentage);
  return Math.max(0, Math.round(discounted * 100));
}

export async function addProductStripe(result: StripeProductInput) {
  await requireAdmin();
  const product = await stripe.products.create({
    name: result.data.title,
    description: result.data.description,
  });
  const price = await stripe.prices.create({
    currency: CURRENCY,
    unit_amount: toUnitAmountCents(
      result.data.price,
      result.data.discountPercentage,
    ),
    product: product.id,
  });
  return { stripeProductId: product.id, stripePriceId: price.id };
}

export async function updateProductStripe(
  stripeProductId: string,
  stripePriceId: string,
  result: StripeProductInput,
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

    if (stripePriceId) {
      await stripe.prices.update(stripePriceId, {
        active: false,
      });
    }

    const newPrice = await stripe.prices.create({
      currency: CURRENCY,
      unit_amount: toUnitAmountCents(
        result.data.price,
        result.data.discountPercentage,
      ),
      product: targetProductId,
    });

    return {
      success: true,
      newPriceId: newPrice.id,
      updatedProductId: targetProductId,
    };
  } catch (error) {
    console.error("Failed updating Stripe product/price:", error);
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
    const archivedProduct = await stripe.products.update(stripeProductId, {
      active: false,
    });
    return archivedProduct;
  } catch (error) {
    console.error("Failed archiving Stripe product:", error);
  }
}
