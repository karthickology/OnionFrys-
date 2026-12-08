
"use server";

import { revalidatePath } from "next/cache";
import { requireDigitalAdmin } from "@/lib/digital/admin";

const ALLOWED_SECTIONS = [
  "made_for_your_space",
  "details_matter",
];

export async function saveDigitalHomepageSection(section) {
  const auth = await requireDigitalAdmin();

  if (!auth.ok) {
    return { success: false, message: auth.message };
  }

  if (!ALLOWED_SECTIONS.includes(section.section_key)) {
    return { success: false, message: "Invalid section." };
  }

  const supabase = auth.supabase;

  const payload = {
    heading: String(section.heading || "").trim(),
    eyebrow: String(section.eyebrow || "").trim(),
    description: String(section.description || "").trim(),
    cover_image_url: section.cover_image_url || null,
    button_text: String(section.button_text || "").trim(),
    button_url: String(section.button_url || "").trim(),
    section_type: "featured",
    product_ids: Array.isArray(section.product_ids)
      ? section.product_ids
      : [],
    is_visible: Boolean(section.is_visible),
    sort_order: Number(section.sort_order) || 0,
  };

  const { data: existing, error: findError } = await supabase
    .from("digital_home_sections")
    .select("id")
    .eq("section_key", section.section_key)
    .maybeSingle();

  if (findError) {
    return { success: false, message: findError.message };
  }

  let result;

  if (existing) {
    result = await supabase
      .from("digital_home_sections")
      .update(payload)
      .eq("id", existing.id);
  } else {
    result = await supabase
      .from("digital_home_sections")
      .insert({
        ...payload,
        section_key: section.section_key,
      });
  }

  if (result.error) {
    return { success: false, message: result.error.message };
  }

  revalidatePath("/digital");
  revalidatePath("/admin/digital-homepage");

  return {
    success: true,
    message: "Homepage section saved successfully.",
  };
}
