"use server";

import { createClient } from "@/lib/supabase/server";

export async function createOrder(input) {
  const supabase = await createClient();

  if (!supabase) {
    return { success: false, message: "Supabase is not configured." };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      message: "Please sign in before placing your order.",
      redirectTo: "/login?next=/checkout",
    };
  }

  if (!user.email) {
    return { success: false, message: "Your account has no email address." };
  }

  const items = input?.items;

  if (!Array.isArray(items) || items.length < 1 || items.length > 30) {
    return { success: false, message: "Your cart is empty or invalid." };
  }

  const validItems = items.map((item) => ({
    variant_id: item.variantId,
    quantity: Number(item.quantity),
  }));

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (
    validItems.some(
      (item) =>
        !uuidPattern.test(item.variant_id || "") ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 20
    )
  ) {
    return {
      success: false,
      message: "Invalid cart items. Refresh your cart.",
    };
  }

  const address = input?.shippingAddress || {};

  const requiredFields = [
    "full_name",
    "phone",
    "address_line",
    "city",
    "country",
  ];

  if (requiredFields.some((field) => !String(address[field] || "").trim())) {
    return {
      success: false,
      message: "Complete all required shipping fields.",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select(`
      full_name,
      first_utm_source,
      first_utm_medium,
      first_utm_campaign,
      first_utm_content,
      first_utm_term
    `)
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Customer profile retrieval failed:", profileError.message);
  }

  const { data, error } = await supabase.rpc("create_simulated_order", {
    p_customer_email: user.email,
    p_customer_name:
      profile?.full_name || user.user_metadata?.full_name || "",
    p_shipping_address: {
      full_name: String(address.full_name).trim(),
      phone: String(address.phone).trim(),
      address_line: String(address.address_line).trim(),
      city: String(address.city).trim(),
      country: String(address.country).trim(),
      postal_code: String(address.postal_code || "").trim(),
    },
    p_items: validItems,
    p_coupon_code: String(input?.couponCode || "").trim() || null,
    p_payment_outcome: "success",
  });

  if (error) {
    return { success: false, message: error.message };
  }

  if (!data?.success) {
    return {
      success: false,
      message: "The simulated payment was unsuccessful.",
    };
  }

  const { data: attributionAttached, error: attributionError } =
    await supabase.rpc("attach_order_attribution", {
      p_order_number: data.order_number,
      p_source: profile?.first_utm_source || null,
      p_medium: profile?.first_utm_medium || null,
      p_campaign: profile?.first_utm_campaign || null,
      p_content: profile?.first_utm_content || null,
      p_term: profile?.first_utm_term || null,
    });

  if (attributionError) {
    console.error("Order attribution RPC error:", attributionError.message);
  } else if (attributionAttached !== true) {
    console.error("Order attribution was not attached:", data.order_number);
  }

  const { data: customerCart, error: cartFetchError } = await supabase
    .from("customer_carts")
    .select("id, status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (cartFetchError) {
    console.error("Cart retrieval failed:", cartFetchError.message);
  } else if (customerCart) {
    const wasAbandoned = customerCart.status === "abandoned";
    const now = new Date().toISOString();

    const { error: cartError } = await supabase
      .from("customer_carts")
      .update({
        status: "converted",
        items: [],
        subtotal: 0,
        abandoned_at: null,
        recovery_status: wasAbandoned ? "recovered" : "not_started",
        recovered_at: wasAbandoned ? now : null,
        updated_at: now,
      })
      .eq("id", customerCart.id);

    if (cartError) {
      console.error("Cart conversion update failed:", cartError.message);
    }
  }

  return {
    success: true,
    orderNumber: data.order_number,
    total: data.total,
    currency: data.currency,
  };
}

export async function createDigitalOrder(input) {
  const supabase = await createClient();

  if (!supabase) {
    return { success: false, message: "Supabase is not configured." };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      message: "Please sign in before placing your order.",
      redirectTo: "/login?next=/checkout",
    };
  }

  if (!user.email) {
    return { success: false, message: "Your account has no email address." };
  }

  const items = input?.items;

  if (!Array.isArray(items) || items.length < 1 || items.length > 30) {
    return { success: false, message: "Your cart is empty or invalid." };
  }

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  const validItems = items.map((item) => ({
    digital_product_id: item.digitalProductId,
    quantity: Number(item.quantity),
  }));

  if (
    validItems.some(
      (item) =>
        !uuidPattern.test(item.digital_product_id || "") ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 20
    )
  ) {
    return {
      success: false,
      message: "Invalid digital products in your cart. Refresh your cart.",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select(`
      full_name,
      first_utm_source,
      first_utm_medium,
      first_utm_campaign,
      first_utm_content,
      first_utm_term
    `)
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Customer profile retrieval failed:", profileError.message);
  }

  const { data, error } = await supabase.rpc(
    "create_simulated_digital_order",
    {
      p_customer_email: user.email,
      p_customer_name:
        profile?.full_name || user.user_metadata?.full_name || "",
      p_items: validItems,
      p_coupon_code: String(input?.couponCode || "").trim() || null,
      p_payment_outcome: "success",
    }
  );

  if (error) {
    console.error("Digital order RPC failed:", error.message);
    return { success: false, message: error.message };
  }

  if (!data?.success) {
    return {
      success: false,
      message: data?.message || "Unable to complete your digital order.",
    };
  }

  const { error: attributionError } = await supabase.rpc(
    "attach_order_attribution",
    {
      p_order_number: data.order_number,
      p_source: profile?.first_utm_source || null,
      p_medium: profile?.first_utm_medium || null,
      p_campaign: profile?.first_utm_campaign || null,
      p_content: profile?.first_utm_content || null,
      p_term: profile?.first_utm_term || null,
    }
  );

  if (attributionError) {
    console.error(
      "Digital order attribution error:",
      attributionError.message
    );
  }

  return {
    success: true,
    orderNumber: data.order_number,
    total: data.total,
    currency: data.currency,
  };
}
