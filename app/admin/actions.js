
export async function createProduct(formData) {
  const { supabase, error: authError } = await getAdminClient();

  if (authError) {
    return { success: false, message: authError };
  }

  const name = String(formData.name || "").trim();
  const slug = String(formData.slug || "").trim().toLowerCase();
  const description = String(formData.description || "").trim();
  const price = Number(formData.price);

  const comparePrice =
    formData.compare_at_price === "" ||
    formData.compare_at_price == null
      ? null
      : Number(formData.compare_at_price);

  const currency = String(formData.currency || "AED")
    .trim()
    .toUpperCase();

  const status = String(formData.status || "draft").trim();
  const isFeatured = formData.is_featured === true;
  const stockQuantity = Number(formData.stock_quantity ?? 0);
  const imagePaths = Array.isArray(formData.image_paths)
    ? formData.image_paths.filter(
        (path) =>
          typeof path === "string" &&
          path.startsWith("products/")
      )
    : [];

  if (!name || !slug) {
    return { success: false, message: "Product name and slug are required." };
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return {
      success: false,
      message: "Use a valid slug, such as mini-desk-lamp.",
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
    return {
      success: false,
      message: "Enter a valid 3-letter currency code, such as AED.",
    };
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

  // Create the product.
  const { data: product, error: productError } = await supabase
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

  // Create a unique SKU for the default variant.
  const sku = `OF-${slug.toUpperCase()}-${crypto.randomUUID()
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

  // Create the initial inventory record.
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

    await supabase.from("products").delete().eq("id", product.id);

    return {
      success: false,
      message: `Initial stock could not be saved: ${inventoryError.message}`,
    };
  }

  // Save uploaded image paths.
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
