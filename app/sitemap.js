
import { getCatalogue } from "@/lib/catalog";

const BASE_URL = "https://onionfrys.store";

export default async function sitemap() {
  const staticPages = [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${BASE_URL}/products`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/digital`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  let productPages = [];

  try {
    const catalogue = await getCatalogue();

    const products = Array.isArray(catalogue)
      ? catalogue
      : catalogue?.products ?? [];

    productPages = products
      .filter((product) => product.slug)
      .map((product) => ({
        url: `${BASE_URL}/products/${product.slug}`,
        lastModified: product.updated_at
          ? new Date(product.updated_at)
          : new Date(),
        changeFrequency: "weekly",
        priority: 0.8,
      }));
  } catch (error) {
    console.error("SEO sitemap product loading failed:", error);
  }

  return [...staticPages, ...productPages];
}
