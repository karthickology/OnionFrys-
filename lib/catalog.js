
import { createClient } from "@/lib/supabase/server";

export async function getCatalogue(options = {}) {
  const supabase = await createClient();

  const page = Math.max(1, Number(options.page) || 1);
  const pageSize = options.pageSize
    ? Math.max(1, Math.min(100, Number(options.pageSize)))
    : null;

  const categorySlug = String(options.category || "").trim();
  const search = String(options.search || "")
    .replace(/[^\p{L}\p{N}\s_-]/gu, " ")
    .trim()
    .slice(0, 100);

  const sort = options.sort || "featured";

  const { data: categoryRows, error: categoryError } = await supabase
    .from("categories")
    .select("id,name,slug")
    .order("name");

  if (categoryError) throw new Error(categoryError.message);

  let categoryProductIds = null;

  if (categorySlug) {
    const selectedCategory = (categoryRows || []).find(
      (item) => item.slug === categorySlug
    );

    if (!selectedCategory) {
      return {
        products: [],
        categories: categoryRows || [],
        total: 0,
        page,
        pageSize,
        hasMore: false,
      };
    }

    const { data: links, error: linksError } = await supabase
      .from("product_categories")
      .select("product_id")
      .eq("category_id", selectedCategory.id);

    if (linksError) throw new Error(linksError.message);

    categoryProductIds = [
      ...new Set((links || []).map((item) => item.product_id)),
    ];

    if (categoryProductIds.length === 0) {
      return {
        products: [],
        categories: categoryRows || [],
        total: 0,
        page,
        pageSize,
        hasMore: false,
      };
    }
  }

  let searchCategoryProductIds = [];

  if (search) {
    const matchingCategories = (categoryRows || []).filter((item) =>
      item.name.toLowerCase().includes(search.toLowerCase())
    );

    if (matchingCategories.length > 0) {
      const { data: categoryLinks, error: categoryLinksError } =
        await supabase
          .from("product_categories")
          .select("product_id")
          .in(
            "category_id",
            matchingCategories.map((item) => item.id)
          );

      if (categoryLinksError) {
        throw new Error(categoryLinksError.message);
      }

      searchCategoryProductIds = [
        ...new Set((categoryLinks || []).map((item) => item.product_id)),
      ];
    }
  }

  let query = supabase
    .from("products")
    .select(
      "id,name,slug,description,price,compare_at_price,currency,is_featured,created_at",
      { count: "exact" }
    )
    .eq("status", "published");

  if (categoryProductIds) {
    query = query.in("id", categoryProductIds);
  }

  if (search) {
    const searchParts = [
      `name.ilike.%${search}%`,
      `description.ilike.%${search}%`,
    ];

    if (searchCategoryProductIds.length > 0) {
      const allowedIds = categoryProductIds
        ? searchCategoryProductIds.filter((id) =>
            categoryProductIds.includes(id)
          )
        : searchCategoryProductIds;

      if (allowedIds.length > 0) {
        searchParts.push(`id.in.(${allowedIds.join(",")})`);
      }
    }

    query = query.or(searchParts.join(","));
  }

  if (sort === "price-low") {
    query = query
      .order("price", { ascending: true })
      .order("created_at", { ascending: false });
  } else if (sort === "price-high") {
    query = query
      .order("price", { ascending: false })
      .order("created_at", { ascending: false });
  } else if (sort === "name") {
    query = query.order("name", { ascending: true });
  } else {
    query = query
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false });
  }

  if (pageSize) {
    const from = (page - 1) * pageSize;
    query = query.range(from, from + pageSize - 1);
  }

  const {
    data: productRows,
    error: productError,
    count,
  } = await query;

  if (productError) throw new Error(productError.message);

  const products = productRows || [];

  if (products.length === 0) {
    return {
      products: [],
      categories: categoryRows || [],
      total: count || 0,
      page,
      pageSize,
      hasMore: false,
    };
  }

  const productIds = products.map((product) => product.id);

  const [
    { data: categoryLinks, error: categoryLinkError },
    { data: imageRows, error: imageError },
    { data: variantRows, error: variantError },
  ] = await Promise.all([
    supabase
      .from("product_categories")
      .select("product_id,category_id")
      .in("product_id", productIds),

    supabase
      .from("product_images")
      .select("product_id,storage_path,alt_text,sort_order")
      .in("product_id", productIds)
      .order("sort_order"),

    supabase
      .from("product_variants")
      .select("id,product_id,sku,is_default")
      .eq("is_active", true)
      .in("product_id", productIds)
      .order("is_default", { ascending: false }),
  ]);

  if (categoryLinkError) throw new Error(categoryLinkError.message);
  if (imageError) throw new Error(imageError.message);
  if (variantError) throw new Error(variantError.message);

  const variantIds = (variantRows || []).map((variant) => variant.id);

  const { data: inventoryRows, error: inventoryError } =
    variantIds.length > 0
      ? await supabase
          .from("inventory")
          .select("variant_id,quantity_on_hand,reserved_quantity")
          .in("variant_id", variantIds)
      : { data: [], error: null };

  if (inventoryError) throw new Error(inventoryError.message);

  const imagesByProduct = new Map();

  for (const image of imageRows || []) {
    const { data } = supabase.storage
      .from("product-images")
      .getPublicUrl(image.storage_path);

    const images = imagesByProduct.get(image.product_id) || [];

    images.push({
      url: data.publicUrl,
      alt: image.alt_text || "",
      sortOrder: image.sort_order ?? 0,
    });

    imagesByProduct.set(image.product_id, images);
  }

  const categoryNames = new Map(
    (categoryRows || []).map((category) => [
      category.id,
      category.name,
    ])
  );

  const categoryIdsByProduct = new Map();
  const categoryNamesByProduct = new Map();

  for (const link of categoryLinks || []) {
    const ids = categoryIdsByProduct.get(link.product_id) || [];
    ids.push(link.category_id);
    categoryIdsByProduct.set(link.product_id, ids);

    const names = categoryNamesByProduct.get(link.product_id) || [];

    if (categoryNames.has(link.category_id)) {
      names.push(categoryNames.get(link.category_id));
    }

    categoryNamesByProduct.set(link.product_id, names);
  }

  const stockByVariant = new Map();

  for (const row of inventoryRows || []) {
    const available = Math.max(
      0,
      Number(row.quantity_on_hand ?? 0) -
        Number(row.reserved_quantity ?? 0)
    );

    stockByVariant.set(row.variant_id, available);
  }

  const defaultVariantByProduct = new Map();

  for (const variant of variantRows || []) {
    if (!defaultVariantByProduct.has(variant.product_id)) {
      defaultVariantByProduct.set(variant.product_id, variant);
    }
  }

  const enrichedProducts = products.map((product) => {
    const variant = defaultVariantByProduct.get(product.id) || null;
    const images = imagesByProduct.get(product.id) || [];

    return {
      ...product,
      images,
      image: images[0]
        ? {
            url: images[0].url,
            alt: images[0].alt,
          }
        : null,
      categoryIds: categoryIdsByProduct.get(product.id) || [],
      categoryNames: categoryNamesByProduct.get(product.id) || [],
      variantId: variant?.id || null,
      sku: variant?.sku || null,
      stock:
        variant && stockByVariant.has(variant.id)
          ? stockByVariant.get(variant.id)
          : null,
    };
  });

  const total = count || 0;

  return {
    products: enrichedProducts,
    categories: categoryRows || [],
    total,
    page,
    pageSize,
    hasMore: pageSize ? page * pageSize < total : false,
  };
}

export async function getProductBySlug(slug) {
  const { products } = await getCatalogue();

  return products.find((product) => product.slug === slug) || null;
}

export async function getRelatedProducts(productId) {
  const supabase = await createClient();

  const { data: recommendations, error } = await supabase
    .from("product_recommendations")
    .select("related_product_id,sort_order")
    .eq("product_id", productId)
    .order("sort_order", { ascending: true });

  if (error) throw new Error(error.message);

  if (!recommendations?.length) return [];

  const { products } = await getCatalogue();

  const productById = new Map(
    products.map((product) => [product.id, product])
  );

  return recommendations
    .map((item) => productById.get(item.related_product_id))
    .filter(Boolean);
}
