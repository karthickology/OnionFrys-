
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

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

  const { data: isAdmin, error } = await supabase.rpc("is_admin");

  if (error || isAdmin !== true) {
    return { error: "Administrator access required." };
  }

  return { supabase };
}

function validatePromotion(data) {
  const title = String(data.title || "").trim();
  const imagePath = String(data.image_path || "").trim();
  const destinationUrl = String(data.destination_url || "").trim();
  const buttonLabel = String(data.button_label || "Shop now").trim();
  const status = String(data.status || "draft");
  const sortOrder = Number(data.sort_order || 0);

  const startsAt = data.starts_at ? new Date(data.starts_at) : null;
  const endsAt = data.ends_at ? new Date(data.ends_at) : null;

  if (!title || !imagePath || !destinationUrl) {
    return {
      error: "Title, poster image and destination link are required.",
    };
  }

  if (!imagePath.startsWith("promotions/")) {
    return { error: "Invalid poster image path." };
  }

  const safeInternalUrl =
    destinationUrl.startsWith("/") &&
    !destinationUrl.startsWith("//");

  let safeExternalUrl = false;

  try {
    const url = new URL(destinationUrl);
    safeExternalUrl = ["http:", "https:"].includes(url.protocol);
  } catch {
    // Invalid external URL.
  }

  if (!safeInternalUrl && !safeExternalUrl) {
    return {
      error: "Enter a valid internal link or HTTP/HTTPS URL.",
    };
  }

  if (!["draft", "published"].includes(status)) {
    return { error: "Invalid promotion status." };
  }

  if (!Number.isInteger(sortOrder)) {
    return { error: "Sort order must be a whole number." };
  }

  if (startsAt && Number.isNaN(startsAt.getTime())) {
    return { error: "Invalid start date." };
  }

  if (endsAt && Number.isNaN(endsAt.getTime())) {
    return { error: "Invalid end date." };
  }

  if (startsAt && endsAt && endsAt <= startsAt) {
    return { error: "End date must be later than start date." };
  }

  return {
    values: {
      title,
      image_path: imagePath,
      destination_url: destinationUrl,
      button_label: buttonLabel || "Shop now",
      status,
      sort_order: sortOrder,
      starts_at: startsAt ? startsAt.toISOString() : null,
      ends_at: endsAt ? endsAt.toISOString() : null,
      updated_at: new Date().toISOString(),
    },
  };
}

export async function createPromotion(formData) {
  const { supabase, error } = await getAdminClient();

  if (error) {
    return { success: false, message: error };
  }

  const validation = validatePromotion(formData);

  if (validation.error) {
    return { success: false, message: validation.error };
  }

  const { data, error: insertError } = await supabase
    .from("promotions")
    .insert(validation.values)
    .select()
    .single();

  if (insertError) {
    return { success: false, message: insertError.message };
  }

  revalidatePath("/admin/promotions");
  revalidatePath("/");

  return { success: true, promotion: data };
}

export async function updatePromotion(id, formData) {
  const { supabase, error } = await getAdminClient();

  if (error) {
    return { success: false, message: error };
  }

  if (!id) {
    return { success: false, message: "Promotion ID is required." };
  }

  const validation = validatePromotion(formData);

  if (validation.error) {
    return { success: false, message: validation.error };
  }

  const { data, error: updateError } = await supabase
    .from("promotions")
    .update(validation.values)
    .eq("id", id)
    .select()
    .maybeSingle();

  if (updateError || !data) {
    return {
      success: false,
      message: updateError?.message || "Promotion not found or update denied.",
    };
  }

  revalidatePath("/admin/promotions");
  revalidatePath("/");

  return { success: true, promotion: data };
}

export async function deletePromotion(id) {
  const { supabase, error } = await getAdminClient();

  if (error) {
    return { success: false, message: error };
  }

  if (!id) {
    return { success: false, message: "Promotion ID is required." };
  }

  const { error: deleteError } = await supabase
    .from("promotions")
    .delete()
    .eq("id", id);

  if (deleteError) {
    return { success: false, message: deleteError.message };
  }

  revalidatePath("/admin/promotions");
  revalidatePath("/");

  return { success: true };
}
