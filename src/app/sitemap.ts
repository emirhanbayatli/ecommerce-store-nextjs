import type { MetadataRoute } from "next";
import { allCategories } from "@/types/types";
import { getCachedProducts } from "@/lib/server/productsData";
import { toCategorySlug } from "@/utils/uiUtils";
import { logger } from "@/utils/logger";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/products`,
      changeFrequency: "daily",
      priority: 0.9,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = allCategories.map(
    (category) => ({
      url: `${baseUrl}/categories/${toCategorySlug(category)}`,
      changeFrequency: "weekly",
      priority: 0.8,
    }),
  );

  let productRoutes: MetadataRoute.Sitemap = [];
  try {
    const products = await getCachedProducts();
    productRoutes = products.map((product) => ({
      url: `${baseUrl}/products/${product.id}`,
      changeFrequency: "weekly",
      priority: 0.7,
    }));
  } catch (error) {
    logger.warn("sitemap", "Failed to include product URLs in sitemap", error);
  }

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
