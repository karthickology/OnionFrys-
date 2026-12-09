
"use server";

import { createClient } from "@/lib/supabase/server";

export async function toggleWishlist(productId) {
  const supabase = await createClient();

  if (!supabase) {
    return { success: false, error: "Database unavailable." };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Please sign in first." };
  }

  const { data: existing, error: lookupError } = await supabase
    .from("wishlist_items")
    .select("id")
    .eq("user_id", user.id)
    .eq("product_id", productId)
    .maybeSingle();

  if (lookupError) {
    return { success: false, error: lookupError.message };
  }

  if (existing) {
    const { error } = await supabase
      .from("wishlist_items")
      .delete()
      .eq("id", existing.id)
      .eq("user_id", user.id);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, saved: false };
  }

  const { error } = await supabase
    .from("wishlist_items")
    .insert({
      user_id: user.id,
      product_id: productId,
    });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, saved: true };
}
