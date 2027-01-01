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
export async function addProductStripe(result: StripeProductInput) {
  await requireAdmin();
  const product = await stripe.products.create({
    name: result.data.title,
    description: result.data.description,
  });
  const price = await stripe.prices.create({
    currency: CURRENCY,
    unit_amount:
      discountCalculation(result.data.price, result.data.discountPercentage) *
      100,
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
    const updatedProduct = await stripe.products.update(stripeProductId, {
      name: result.data.title,
      description: result.data.description,
    });

    await stripe.prices.update(stripePriceId, {
      active: false,
    });

    const newPrice = await stripe.prices.create({
      currency: CURRENCY,
      unit_amount:
        discountCalculation(result.data.price, result.data.discountPercentage) *
        100,
      product: updatedProduct.id,
    });

    return {
      success: true,
      newPriceId: newPrice.id,
      updatedProductId: updatedProduct.id,
    };
  } catch (error) {
    console.error(error);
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
    console.error(error);
  }
}
