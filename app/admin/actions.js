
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

const allowedExperimentStatuses = [
  "draft",
  "running",
  "paused",
  "completed",
];

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getAdminClient() {
  const supabase = await createClient();

  if (!supabase) return { error: "Supabase is not configured." };

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Please sign in." };

  const { data: isAdmin, error } = await supabase.rpc("is_admin");

  if (error || isAdmin !== true) {
    return { error: "Administrator access required." };
  }

  return { supabase };
}

function cleanText(value, maxLength = 5000) {
  return String(value ?? "").trim().slice(0, maxLength);
}

function validSlug(value) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function revalidateProductPages(productType, slug) {
  revalidatePath("/admin");
  revalidatePath("/admin/marketing");
  revalidatePath("/admin/products");
  revalidatePath("/");

  if (productType === "physical") {
    revalidatePath("/products");
    if (slug) {
      revalidatePath(`/products/${slug}`);
      revalidatePath(`/admin/products/${slug}`);
    }
  }

  if (productType === "digital") {
    revalidatePath("/digital");
    if (slug) {
      revalidatePath(`/digital/${slug}`);
    }
  }
}

// ============================================
// EXPERIMENT MANAGEMENT
// ============================================

async function getExperimentProduct(supabase, productType, productId) {
  const table =
    productType === "physical" ? "products" : "digital_products";

  const { data, error } = await supabase
    .from(table)
    .select("id, slug")
    .eq("id", productId)
    .maybeSingle();

  if (error) {
    return {
      error: `Could not verify the product: ${error.message}`,
    };
  }

  if (!data) {
    return { error: "The selected product could not be found." };
  }

  return { product: data };
}

/**
 * Create or update a product experiment.
 */
export async function saveProductExperiment(formData) {
  const { supabase, error: authError } = await getAdminClient();

  if (authError) {
    return { success: false, message: authError };
  }

  if (!formData || typeof formData !== "object") {
    return {
      success: false,
      message: "Invalid experiment information.",
    };
  }

  const id = cleanText(formData.id, 100);
  const productType = cleanText(formData.product_type, 20);
  const productId = cleanText(formData.product_id, 100);
  const experimentName = cleanText(formData.experiment_name, 200);
  const status = cleanText(formData.status || "draft", 20);
  const trafficPercentage = Number(formData.traffic_percentage ?? 100);

  if (id && !UUID_PATTERN.test(id)) {
    return {
      success: false,
      message: "Invalid experiment ID.",
    };
  }

  if (!["physical", "digital"].includes(productType)) {
    return {
      success: false,
      message: "Choose a valid product type.",
    };
  }

  if (!UUID_PATTERN.test(productId)) {
    return {
      success: false,
      message: "A valid product ID is required.",
    };
  }

  if (!experimentName) {
    return {
      success: false,
      message: "Enter an experiment name.",
    };
  }

  if (!allowedExperimentStatuses.includes(status)) {
    return {
      success: false,
      message: "Invalid experiment status.",
    };
  }

  if (
    !Number.isFinite(trafficPercentage) ||
    trafficPercentage < 0 ||
    trafficPercentage > 100
  ) {
    return {
      success: false,
      message: "Traffic allocation must be between 0 and 100.",
    };
  }

  const variants = Array.isArray(formData.variants)
    ? formData.variants
    : [];

  if (variants.length < 2 || variants.length > 26) {
    return {
      success: false,
      message: "An experiment must have between 2 and 26 variants.",
    };
  }

  const cleanedVariants = [];
  const usedKeys = new Set();

  for (let index = 0; index < variants.length; index++) {
    const variant = variants[index];

    if (!variant || typeof variant !== "object") {
      return {
        success: false,
        message: `Variant ${index + 1} is invalid.`,
      };
    }

    const variantKey = cleanText(
      variant.variant_key,
      1
    ).toUpperCase();

    const variantName = cleanText(variant.variant_name, 150);
    const trafficWeight = Number(variant.traffic_weight);
    const isControl = variant.is_control === true;
    const content =
      variant.content &&
      typeof variant.content === "object" &&
      !Array.isArray(variant.content)
        ? variant.content
        : null;

    if (!/^[A-Z]$/.test(variantKey)) {
      return {
        success: false,
        message: `Variant ${index + 1} must use a letter from A to Z.`,
      };
    }

    if (usedKeys.has(variantKey)) {
      return {
        success: false,
        message: `Variant ${variantKey} is duplicated.`,
      };
    }

    usedKeys.add(variantKey);

    if (!variantName) {
      return {
        success: false,
        message: `Enter a name for variant ${variantKey}.`,
      };
    }

    if (
      !Number.isFinite(trafficWeight) ||
      trafficWeight <= 0 ||
      trafficWeight > 100
    ) {
      return {
        success: false,
        message: `Variant ${variantKey} must have a traffic weight greater than 0 and no more than 100.`,
      };
    }

    if (!content) {
      return {
        success: false,
        message: `Variant ${variantKey} has invalid content. Content must be an object.`,
      };
    }

    let serializedContent;

    try {
      serializedContent = JSON.stringify(content);

      if (serializedContent.length > 100000) {
        return {
          success: false,
          message: `Variant ${variantKey} content is too large.`,
        };
      }
    } catch {
      return {
        success: false,
        message: `Variant ${variantKey} content could not be processed.`,
      };
    }

    cleanedVariants.push({
      variant_key: variantKey,
      variant_name: variantName,
      traffic_weight: trafficWeight,
      is_control: isControl,
      content: JSON.parse(serializedContent),
      sort_order: Number.isInteger(Number(variant.sort_order))
        ? Number(variant.sort_order)
        : index,
    });
  }

  const totalWeight = cleanedVariants.reduce(
    (total, variant) => total + variant.traffic_weight,
    0
  );

  if (Math.abs(totalWeight - 100) > 0.01) {
    return {
      success: false,
      message: `Variant traffic weights must total 100%. Current total: ${totalWeight}%.`,
    };
  }

  const controlVariants = cleanedVariants.filter(
    (variant) => variant.is_control
  );

  if (controlVariants.length !== 1) {
    return {
      success: false,
      message: "Choose exactly one control variant.",
    };
  }

  if (status === "running" && trafficPercentage === 0) {
    return {
      success: false,
      message: "A running experiment must have traffic allocation above 0%.",
    };
  }

  // Verify that the target product exists.
  const { product, error: productError } =
    await getExperimentProduct(supabase, productType, productId);

  if (productError) {
    return { success: false, message: productError };
  }

  // If updating, make sure the experiment exists and belongs to
  // the same product.
  if (id) {
    const { data: existingExperiment, error: existingError } =
      await supabase
        .from("product_experiments")
        .select("id, product_type, product_id")
        .eq("id", id)
        .maybeSingle();

    if (existingError || !existingExperiment) {
      return {
        success: false,
        message:
          existingError?.message || "Experiment could not be found.",
      };
    }

    if (
      existingExperiment.product_type !== productType ||
      existingExperiment.product_id !== productId
    ) {
      return {
        success: false,
        message: "An experiment cannot be moved to another product.",
      };
    }
  }

  const experimentPayload = {
    product_type: productType,
    product_id: productId,
    experiment_name: experimentName,
    status,
    traffic_percentage: trafficPercentage,
    updated_at: new Date().toISOString(),
  };

  let experiment;
  let experimentError;

  if (id) {
    const result = await supabase
      .from("product_experiments")
      .update(experimentPayload)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    experiment = result.data;
    experimentError = result.error;
  } else {
    const result = await supabase
      .from("product_experiments")
      .insert(experimentPayload)
      .select("*")
      .single();

    experiment = result.data;
    experimentError = result.error;
  }

  if (experimentError || !experiment) {
    return {
      success: false,
      message:
        experimentError?.code === "23505"
          ? "This product already has a running experiment, or an experiment with that name."
          : experimentError?.message || "Experiment could not be saved.",
    };
  }

  // Prepare the experiment's control variant for an update.
  // This prevents a unique-control constraint conflict when
  // changing the control from one variant to another.
  const { error: clearControlError } = await supabase
    .from("product_experiment_variants")
    .update({ is_control: false })
    .eq("experiment_id", experiment.id);

  if (clearControlError) {
    return {
      success: false,
      message: `Experiment settings were saved, but the existing control variant could not be reset: ${clearControlError.message}`,
      experiment,
    };
  }

  // Add or update all submitted variants.
  const variantRows = cleanedVariants.map((variant) => ({
    ...variant,
    experiment_id: experiment.id,
    updated_at: new Date().toISOString(),
  }));

  const { error: variantError } = await supabase
    .from("product_experiment_variants")
    .upsert(variantRows, {
      onConflict: "experiment_id,variant_key",
    });

  if (variantError) {
    return {
      success: false,
      message: `Experiment settings were saved, but variants could not be saved: ${variantError.message}`,
      experiment,
    };
  }

  // Remove variants that were deleted from the submitted configuration.
  const submittedKeys = cleanedVariants.map(
    (variant) => variant.variant_key
  );

  const { data: existingVariants, error: existingVariantsError } =
    await supabase
      .from("product_experiment_variants")
      .select("id, variant_key")
      .eq("experiment_id", experiment.id);

  if (existingVariantsError) {
    return {
      success: false,
      message: `Variants were saved, but the old variant list could not be checked: ${existingVariantsError.message}`,
      experiment,
    };
  }

  const obsoleteVariantIds = (existingVariants || [])
    .filter((variant) => !submittedKeys.includes(variant.variant_key))
    .map((variant) => variant.id);

  if (obsoleteVariantIds.length > 0) {
    const { error: deleteVariantsError } = await supabase
      .from("product_experiment_variants")
      .delete()
      .in("id", obsoleteVariantIds);

    if (deleteVariantsError) {
      return {
        success: false,
        message: `Experiment was saved, but old variants could not be removed: ${deleteVariantsError.message}`,
        experiment,
      };
    }
  }

  revalidateProductPages(productType, product.slug);

  return {
    success: true,
    experiment,
    message: id
      ? "Experiment updated successfully."
      : "Experiment created successfully.",
  };
}

/**
 * Delete an experiment.
 * Its variants are automatically deleted by the database cascade.
 */
export async function deleteProductExperiment(experimentId) {
  const { supabase, error: authError } = await getAdminClient();

  if (authError) {
    return { success: false, message: authError };
  }

  const id = cleanText(experimentId, 100);

  if (!UUID_PATTERN.test(id)) {
    return {
      success: false,
      message: "Invalid experiment ID.",
    };
  }

  const { data: experiment, error: lookupError } = await supabase
    .from("product_experiments")
    .select("id, product_type, product_id")
    .eq("id", id)
    .maybeSingle();

  if (lookupError || !experiment) {
    return {
      success: false,
      message: lookupError?.message || "Experiment not found.",
    };
  }

  const { error } = await supabase
    .from("product_experiments")
    .delete()
    .eq("id", id);

  if (error) {
    return {
      success: false,
      message: error.message,
    };
  }

  const { product } = await getExperimentProduct(
    supabase,
    experiment.product_type,
    experiment.product_id
  );

  revalidateProductPages(
    experiment.product_type,
    product?.slug
  );

  return {
    success: true,
    message: "Experiment and its variants deleted successfully.",
  };
}

// ============================================
// UPDATE ORDER STATUS
// ============================================

export async function updateOrderStatus(orderId, newStatus) {
  if (!allowedStatuses.includes(newStatus)) {
    return { success: false, message: "Invalid order status." };
  }

  const { supabase, error: authError } = await getAdminClient();
  if (authError) return { success: false, message: authError };

  const { data, error } = await supabase
    .from("orders")
    .update({ status: newStatus })
    .eq("id", orderId)
    .select("id, status")
    .maybeSingle();

  if (error) return { success: false, message: error.message };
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

// ============================================
// CREATE PHYSICAL PRODUCT
// ============================================

export async function createProduct(formData) {
  const { supabase, error: authError } = await getAdminClient();
  if (authError) return { success: false, message: authError };

  const name = cleanText(formData.name, 200);
  const slug = cleanText(formData.slug, 200).toLowerCase();
  const description = cleanText(formData.description, 10000);
  const seoTitle = cleanText(formData.seo_title, 70);
  const seoDescription = cleanText(formData.seo_description, 160);
  const price = Number(formData.price);

  const comparePrice =
    formData.compare_at_price === "" ||
    formData.compare_at_price == null
      ? null
      : Number(formData.compare_at_price);

  const currency = cleanText(formData.currency || "AED", 3).toUpperCase();
  const status = cleanText(formData.status || "draft", 20);
  const isFeatured = formData.is_featured === true;
  const stockQuantity = Number(formData.stock_quantity ?? 0);

  const imagePaths = Array.isArray(formData.image_paths)
    ? formData.image_paths.filter(
        (path) =>
          typeof path === "string" &&
          path.startsWith("products/") &&
          !path.includes("..")
      )
    : [];

  const imageAltTexts = Array.isArray(formData.image_alt_texts)
    ? formData.image_alt_texts.map((alt) => cleanText(alt, 250))
    : [];

  if (!name || !slug || !validSlug(slug)) {
    return {
      success: false,
      message: "Enter a product name and a valid URL slug.",
    };
  }

  if (!Number.isFinite(price) || price <= 0) {
    return { success: false, message: "Enter a valid product price." };
  }

  if (
    comparePrice !== null &&
    (!Number.isFinite(comparePrice) || comparePrice <= price)
  ) {
    return {
      success: false,
      message: "Compare-at price must be higher than the selling price.",
    };
  }

  if (!/^[A-Z]{3}$/.test(currency)) {
    return { success: false, message: "Enter a valid 3-letter currency code." };
  }

  if (!["draft", "published"].includes(status)) {
    return { success: false, message: "Invalid product status." };
  }

  if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
    return {
      success: false,
      message: "Stock quantity must be a whole number of zero or more.",
    };
  }

  const { data: product, error: productError } = await supabase
    .from("products")
    .insert({
      name,
      slug,
      description: description || null,
      seo_title: seoTitle || null,
      seo_description: seoDescription || null,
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

  const sku = `OF-${slug.toUpperCase()}-${crypto
    .randomUUID()
    .replace(/-/g, "")
    .slice(0, 8)
    .toUpperCase()}`;

  const { data: variant, error: variantError } = await supabase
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
    await supabase.from("products").delete().eq("id", product.id);
    return {
      success: false,
      message: `Product variant could not be created: ${variantError.message}`,
    };
  }

  const { error: inventoryError } = await supabase
    .from("inventory")
    .insert({
      variant_id: variant.id,
      quantity_on_hand: stockQuantity,
      reserved_quantity: 0,
    });

  if (inventoryError) {
    await supabase.from("product_variants").delete().eq("id", variant.id);
    await supabase.from("products").delete().eq("id", product.id);

    return {
      success: false,
      message: `Initial stock could not be saved: ${inventoryError.message}`,
    };
  }

  if (imagePaths.length > 0) {
    const imageRows = imagePaths.map((path, index) => ({
      product_id: product.id,
      storage_path: path,
      alt_text: imageAltTexts[index] || null,
      sort_order: index,
    }));

    const { error: imageError } = await supabase
      .from("product_images")
      .insert(imageRows);

    if (imageError) {
      await supabase.from("inventory").delete().eq("variant_id", variant.id);
      await supabase.from("product_variants").delete().eq("id", variant.id);
      await supabase.from("products").delete().eq("id", product.id);

      return {
        success: false,
        message: `Product images could not be saved: ${imageError.message}`,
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

// ============================================
// UPDATE PHYSICAL PRODUCT DETAILS + SEO + IMAGE ALT TEXT
// ============================================

export async function updateProductDetails(productId, formData) {
  const { supabase, error: authError } = await getAdminClient();
  if (authError) return { success: false, message: authError };

  const id = cleanText(productId, 100);
  const name = cleanText(formData.name, 200);
  const slug = cleanText(formData.slug, 200).toLowerCase();
  const description = cleanText(formData.description, 10000);
  const seoTitle = cleanText(formData.seo_title, 70);
  const seoDescription = cleanText(formData.seo_description, 160);

  if (!id || !name || !validSlug(slug)) {
    return {
      success: false,
      message: "Enter a product name and a valid URL slug.",
    };
  }

  const { data: existing, error: existingError } = await supabase
    .from("products")
    .select("id, slug")
    .eq("id", id)
    .maybeSingle();

  if (existingError || !existing) {
    return {
      success: false,
      message: existingError?.message || "Product not found.",
    };
  }

  const { data: product, error } = await supabase
    .from("products")
    .update({
      name,
      slug,
      description: description || null,
      seo_title: seoTitle || null,
      seo_description: seoDescription || null,
    })
    .eq("id", id)
    .select("id, name, slug")
    .maybeSingle();

  if (error) {
    return {
      success: false,
      message:
        error.code === "23505"
          ? "That URL slug is already being used by another product."
          : error.message,
    };
  }

  if (!product) {
    return { success: false, message: "Product was not updated." };
  }

  const imageAltTexts = Array.isArray(formData.image_alt_texts)
    ? formData.image_alt_texts
    : [];

  for (const item of imageAltTexts) {
    if (!item?.id) continue;

    const { error: imageError } = await supabase
      .from("product_images")
      .update({ alt_text: cleanText(item.alt_text, 250) || null })
      .eq("id", item.id)
      .eq("product_id", id);

    if (imageError) {
      return {
        success: false,
        message: `Product details saved, but an image alt text could not be saved: ${imageError.message}`,
      };
    }
  }

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${existing.slug}`);
  revalidatePath(`/admin/products/${product.slug}`);
  revalidatePath(`/products/${existing.slug}`);
  revalidatePath(`/products/${product.slug}`);
  revalidatePath("/products");
  revalidatePath("/");

  return {
    success: true,
    product,
    message: "Product details and SEO settings saved successfully.",
  };
}

// ============================================
// KEEP LEGACY DESCRIPTION ACTION
// ============================================

export async function updateProductDescription(productId, description) {
  const { supabase, error: authError } = await getAdminClient();
  if (authError) return { success: false, message: authError };

  const id = cleanText(productId, 100);
  if (!id) return { success: false, message: "Invalid product." };

  const { data, error } = await supabase
    .from("products")
    .update({ description: cleanText(description, 10000) || null })
    .eq("id", id)
    .select("id, name, slug, description")
    .maybeSingle();

  if (error) return { success: false, message: error.message };
  if (!data) return { success: false, message: "Product was not updated." };

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${data.slug}`);
  revalidatePath(`/products/${data.slug}`);
  revalidatePath("/");

  return {
    success: true,
    message: "Product description updated successfully.",
  };
}

// ============================================
// CREATE COUPON
// ============================================

export async function createCoupon(formData) {
  const { supabase, error: authError } = await getAdminClient();
  if (authError) return { success: false, message: authError };

  const code = cleanText(formData.code, 100).toUpperCase();
  const description = cleanText(formData.description, 1000);
  const discountType = cleanText(formData.discount_type, 30);
  const discountValue = Number(formData.discount_value);

  const minimumOrderAmount =
    formData.minimum_order_amount === "" ||
    formData.minimum_order_amount == null
      ? 0
      : Number(formData.minimum_order_amount);

  const usageLimit =
    formData.usage_limit === "" || formData.usage_limit == null
      ? null
      : Number(formData.usage_limit);

  const startsAt = formData.starts_at ? new Date(formData.starts_at) : null;
  const expiresAt = formData.expires_at ? new Date(formData.expires_at) : null;
  const isActive = formData.is_active === true;

  if (!code || !/^[A-Z0-9_-]+$/.test(code)) {
    return {
      success: false,
      message: "Enter a valid coupon code using letters, numbers, hyphens or underscores.",
    };
  }

  if (!["percentage", "fixed"].includes(discountType)) {
    return { success: false, message: "Choose percentage or fixed discount." };
  }

  if (
    !Number.isFinite(discountValue) ||
    discountValue <= 0 ||
    (discountType === "percentage" && discountValue > 100)
  ) {
    return {
      success: false,
      message:
        discountType === "percentage"
          ? "Percentage discount must be between 1 and 100."
          : "Enter a valid fixed discount amount.",
    };
  }

  if (!Number.isFinite(minimumOrderAmount) || minimumOrderAmount < 0) {
    return { success: false, message: "Enter a valid minimum order amount." };
  }

  if (usageLimit !== null && (!Number.isInteger(usageLimit) || usageLimit < 1)) {
    return { success: false, message: "Usage limit must be a positive whole number." };
  }

  if (startsAt && Number.isNaN(startsAt.getTime())) {
    return { success: false, message: "Enter a valid start date." };
  }

  if (expiresAt && Number.isNaN(expiresAt.getTime())) {
    return { success: false, message: "Enter a valid expiry date." };
  }

  if (startsAt && expiresAt && expiresAt <= startsAt) {
    return {
      success: false,
      message: "Expiry date must be later than the start date.",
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
      starts_at: startsAt ? startsAt.toISOString() : null,
      expires_at: expiresAt ? expiresAt.toISOString() : null,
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
