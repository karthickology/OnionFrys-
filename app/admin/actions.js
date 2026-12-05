
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const allowedStatuses = [
  "pending",
  "processing",
  "completed",
  "cancelled",
  "failed",
];

async function getAdminClient() {
  const supabase = await createClient();

  if (!supabase) {
    return { error: "Supabase is not configured." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Please sign in." };
  }

  const { data: isAdmin, error } =
    await supabase.rpc("is_admin");

  if (error || isAdmin !== true) {
    return { error: "Administrator access required." };
  }

  return { supabase };
}

// ------------------------------------
// UPDATE ORDER STATUS
// ------------------------------------

export async function updateOrderStatus(orderId, newStatus) {
  if (!allowedStatuses.includes(newStatus)) {
    return {
      success: false,
      message: "Invalid order status.",
    };
  }

  const { supabase, error: authError } =
    await getAdminClient();

  if (authError) {
    return { success: false, message: authError };
  }

  const { data, error } = await supabase
    .from("orders")
    .update({ status: newStatus })
    .eq("id", orderId)
    .select("id, status")
    .maybeSingle();

  if (error) {
    return { success: false, message: error.message };
  }

  if (!data) {
    return {
      success: false,
      message: "No order was updated. Check database permissions.",
    };
  }

  revalidatePath("/admin");

  return {
    success: true,
    status: data.status,
    message: `Order status saved as ${data.status}.`,
  };
}

// ------------------------------------
// CREATE PRODUCT + VARIANT + STOCK + IMAGES
// ------------------------------------

export async function createProduct(formData) {
  const { supabase, error: authError } =
    await getAdminClient();

  if (authError) {
    return { success: false, message: authError };
  }

  const name = String(formData.name || "").trim();

  const slug = String(formData.slug || "")
    .trim()
    .toLowerCase();

  const description =
    String(formData.description || "").trim();

  const price = Number(formData.price);

  const comparePrice =
    formData.compare_at_price === "" ||
    formData.compare_at_price == null
      ? null
      : Number(formData.compare_at_price);

  const currency = String(
    formData.currency || "AED"
  ).trim().toUpperCase();

  const status = String(
    formData.status || "draft"
  ).trim();

  const isFeatured = formData.is_featured === true;

  const stockQuantity = Number(
    formData.stock_quantity ?? 0
  );

  const imagePaths = Array.isArray(formData.image_paths)
    ? formData.image_paths.filter(
        (path) =>
          typeof path === "string" &&
          path.startsWith("products/") &&
          !path.includes("..")
      )
    : [];

  // Validate product information.

  if (!name || !slug) {
    return {
      success: false,
      message: "Product name and slug are required.",
    };
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return {
      success: false,
      message: "Use a valid slug, such as mini-desk-lamp.",
    };
  }

  if (!Number.isFinite(price) || price <= 0) {
    return {
      success: false,
      message: "Enter a valid product price.",
    };
  }

  if (
    comparePrice !== null &&
    (!Number.isFinite(comparePrice) ||
      comparePrice <= price)
  ) {
    return {
      success: false,
      message:
        "Compare-at price must be higher than the selling price.",
    };
  }

  if (!/^[A-Z]{3}$/.test(currency)) {
    return {
      success: false,
      message:
        "Enter a valid 3-letter currency code, such as AED.",
    };
  }

  if (!["draft", "published"].includes(status)) {
    return {
      success: false,
      message: "Invalid product status.",
    };
  }

  if (
    !Number.isInteger(stockQuantity) ||
    stockQuantity < 0
  ) {
    return {
      success: false,
      message:
        "Stock quantity must be a whole number of zero or more.",
    };
  }

  // 1. Create product.

  const { data: product, error: productError } =
    await supabase
      .from("products")
      .insert({
        name,
        slug,
        description: description || null,
        price,
        compare_at_price: comparePrice,
        currency,
        status,
        is_featured: isFeatured,
      })
      .select("id, name, slug")
      .single();

  if (productError) {
    return {
      success: false,
      message:
        productError.code === "23505"
          ? "A product with this slug already exists."
          : productError.message,
    };
  }

  // 2. Create a default variant with a unique SKU.

  const sku = `OF-${slug.toUpperCase()}-${crypto
    .randomUUID()
    .replace(/-/g, "")
    .slice(0, 8)
    .toUpperCase()}`;

  const { data: variant, error: variantError } =
    await supabase
      .from("product_variants")
      .insert({
        product_id: product.id,
        name: "Default",
        sku,
        attributes: {},
        is_default: true,
        is_active: true,
      })
      .select("id")
      .single();

  if (variantError) {
    await supabase
      .from("products")
      .delete()
      .eq("id", product.id);

    return {
      success: false,
      message:
        `Product variant could not be created: ${variantError.message}`,
    };
  }

  // 3. Create initial inventory.

  const { error: inventoryError } = await supabase
    .from("inventory")
    .insert({
      variant_id: variant.id,
      quantity_on_hand: stockQuantity,
      reserved_quantity: 0,
    });

  if (inventoryError) {
    await supabase
      .from("product_variants")
      .delete()
      .eq("id", variant.id);

    await supabase
      .from("products")
      .delete()
      .eq("id", product.id);

    return {
      success: false,
      message:
        `Initial stock could not be saved: ${inventoryError.message}`,
    };
  }

  // 4. Save product image records.

  if (imagePaths.length > 0) {
    const imageRows = imagePaths.map((path, index) => ({
      product_id: product.id,
      storage_path: path,
      sort_order: index,
    }));

    const { error: imageError } = await supabase
      .from("product_images")
      .insert(imageRows);

    if (imageError) {
      await supabase
        .from("inventory")
        .delete()
        .eq("variant_id", variant.id);

      await supabase
        .from("product_variants")
        .delete()
        .eq("id", variant.id);

      await supabase
        .from("products")
        .delete()
        .eq("id", product.id);

      return {
        success: false,
        message:
          `Product images could not be saved: ${imageError.message}`,
      };
    }
  }

  revalidatePath("/admin/products");
  revalidatePath("/");
  revalidatePath("/products");

  return {
    success: true,
    product,
    message: "Product created successfully.",
  };
}

// ------------------------------------
// UPDATE PRODUCT DESCRIPTION
// ------------------------------------

export async function updateProductDescription(
  productId,
  description
) {
  const { supabase, error: authError } =
    await getAdminClient();

  if (authError) {
    return { success: false, message: authError };
  }

  const id = String(productId || "").trim();

  const cleanDescription = String(
    description || ""
  ).trim();

  if (!id) {
    return {
      success: false,
      message: "Invalid product.",
    };
  }

  const { data, error } = await supabase
    .from("products")
    .update({
      description: cleanDescription || null,
    })
    .eq("id", id)
    .select("id, name, slug, description")
    .maybeSingle();

  if (error) {
    return {
      success: false,
      message: error.message,
    };
  }

  if (!data) {
    return {
      success: false,
      message: "Product was not updated.",
    };
  }

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${data.slug}`);
  revalidatePath(`/products/${data.slug}`);
  revalidatePath("/");

  return {
    success: true,
    message: "Product description updated successfully.",
  };
}

// ------------------------------------
// CREATE COUPON
// ------------------------------------

export async function createCoupon(formData) {
  const { supabase, error: authError } =
    await getAdminClient();

  if (authError) {
    return { success: false, message: authError };
  }

  const code = String(formData.code || "")
    .trim()
    .toUpperCase();

  const description = String(
    formData.description || ""
  ).trim();

  const discountType = String(
    formData.discount_type || ""
  ).trim();

  const discountValue = Number(
    formData.discount_value
  );

  const minimumOrderAmount =
    formData.minimum_order_amount === "" ||
    formData.minimum_order_amount == null
      ? 0
      : Number(formData.minimum_order_amount);

  const usageLimit =
    formData.usage_limit === "" ||
    formData.usage_limit == null
      ? null
      : Number(formData.usage_limit);

  const startsAt = formData.starts_at
    ? new Date(formData.starts_at)
    : null;

  const expiresAt = formData.expires_at
    ? new Date(formData.expires_at)
    : null;

  const isActive = formData.is_active === true;

  if (!code || !/^[A-Z0-9_-]+$/.test(code)) {
    return {
      success: false,
      message:
        "Enter a valid coupon code using letters, numbers, hyphens or underscores.",
    };
  }

  if (!["percentage", "fixed"].includes(discountType)) {
    return {
      success: false,
      message: "Choose percentage or fixed discount.",
    };
  }

  if (
    !Number.isFinite(discountValue) ||
    discountValue <= 0 ||
    (discountType === "percentage" &&
      discountValue > 100)
  ) {
    return {
      success: false,
      message:
        discountType === "percentage"
          ? "Percentage discount must be between 1 and 100."
          : "Enter a valid fixed discount amount.",
    };
  }

  if (
    !Number.isFinite(minimumOrderAmount) ||
    minimumOrderAmount < 0
  ) {
    return {
      success: false,
      message: "Enter a valid minimum order amount.",
    };
  }

  if (
    usageLimit !== null &&
    (!Number.isInteger(usageLimit) || usageLimit < 1)
  ) {
    return {
      success: false,
      message: "Usage limit must be a positive whole number.",
    };
  }

  if (startsAt && Number.isNaN(startsAt.getTime())) {
    return {
      success: false,
      message: "Enter a valid start date.",
    };
  }

  if (expiresAt && Number.isNaN(expiresAt.getTime())) {
    return {
      success: false,
      message: "Enter a valid expiry date.",
    };
  }

  if (startsAt && expiresAt && expiresAt <= startsAt) {
    return {
      success: false,
      message:
        "Expiry date must be later than the start date.",
    };
  }

  const { data, error } = await supabase
    .from("coupons")
    .insert({
      code,
      description: description || null,
      discount_type: discountType,
      discount_value: discountValue,
      minimum_order_amount: minimumOrderAmount,
      starts_at: startsAt
        ? startsAt.toISOString()
        : null,
      expires_at: expiresAt
        ? expiresAt.toISOString()
        : null,
      usage_limit: usageLimit,
      usage_count: 0,
      is_active: isActive,
    })
    .select("id, code")
    .single();

  if (error) {
    return {
      success: false,
      message:
        error.code === "23505"
          ? "This coupon code already exists."
          : error.message,
    };
  }

  revalidatePath("/admin/marketing");

  return {
    success: true,
    coupon: data,
    message: "Coupon created successfully.",
  };
}
