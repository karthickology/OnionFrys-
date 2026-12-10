
import { getCatalogue } from "@/lib/catalog";
import { createDigitalServerClient } from "@/lib/digital/supabase";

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
    {
      url: `${BASE_URL}/digital/products`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  let productPages = [];
  let digitalProductPages = [];

  // Published physical products
  try {
    const { products } = await getCatalogue();

    productPages = (products || [])
      .filter(
        (product) =>
          product.slug && product.status === "published"
      )
      .map((product) => ({
        url: `${BASE_URL}/products/${product.slug}`,
        ...(product.updated_at
          ? { lastModified: new Date(product.updated_at) }
          : {}),
        changeFrequency: "weekly",
        priority: 0.8,
      }));
  } catch (error) {
    console.error("Physical product sitemap error:", error);
  }

  // Published digital products
  try {
    const supabase = await createDigitalServerClient();

    const { data: products, error } = await supabase
      .from("digital_products")
      .select("slug, updated_at")
      .eq("status", "published");

    if (error) throw error;

    digitalProductPages = (products || [])
      .filter((product) => product.slug)
      .map((product) => ({
        url: `${BASE_URL}/digital/${product.slug}`,
        ...(product.updated_at
          ? { lastModified: new Date(product.updated_at) }
          : {}),
        changeFrequency: "weekly",
        priority: 0.7,
      }));
  } catch (error) {
    console.error("Digital product sitemap error:", error);
  }

  return [
    ...staticPages,
    ...productPages,
    ...digitalProductPages,
  ];
}
