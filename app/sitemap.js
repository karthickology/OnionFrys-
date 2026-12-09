
import { getCatalogue } from "@/lib/catalog";

const BASE_URL = "https://onionfrys.store";

export default async function sitemap() {
  const staticPages = [
    {
      url: BASE_URL,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${BASE_URL}/products`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/digital`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  try {
    const { products } = await getCatalogue();

    const productPages = (products || [])
      .filter((product) => product.slug)
      .map((product) => ({
        url: `${BASE_URL}/products/${product.slug}`,
        lastModified: product.updated_at
          ? new Date(product.updated_at)
          : undefined,
        changeFrequency: "weekly",
        priority: 0.8,
      }));

    return [...staticPages, ...productPages];
  } catch (error) {
    console.error("Sitemap generation failed:", error);

    return staticPages;
  }
}
