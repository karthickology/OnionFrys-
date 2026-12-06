
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const SECTION_LIMITS = {
  featured_finds: 1,
  explore_collection: 3,
  best_of_onionfrys: 6,
  made_for_your_space: 1,
  new_at_onionfrys: 2,
  details_matter: 1,
};

async function getAdminClient() {
  const supabase = await createClient();

  if (!supabase) {
    return { error: "Supabase is not configured." };
  }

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

export async function saveHomepageSections(selections) {
  const { supabase, error } = await getAdminClient();

  if (error) return { success: false, message: error };

  if (!selections || typeof selections !== "object") {
    return { success: false, message: "Invalid selections." };
  }

  for (const [sectionKey, limit] of Object.entries(SECTION_LIMITS)) {
    const productIds = selections[sectionKey];

    if (
      !Array.isArray(productIds) ||
      productIds.length < 1 ||
      productIds.length > limit ||
      productIds.some((id) => typeof id !== "string") ||
      new Set(productIds).size !== productIds.length
    ) {
      return {
        success: false,
        message: `Choose between 1 and ${limit} product(s) for ${sectionKey.replaceAll("_", " ")}.`,
      };
    }
  }

  for (const sectionKey of Object.keys(SECTION_LIMITS)) {
    const { error: saveError } = await supabase.rpc(
      "save_homepage_section_products",
      {
        p_section_key: sectionKey,
        p_product_ids: selections[sectionKey],
      }
    );

    if (saveError) {
      return {
        success: false,
        message: `Could not save ${sectionKey.replaceAll("_", " ")}: ${saveError.message}`,
      };
    }
  }

  revalidatePath("/admin/homepage");
  revalidatePath("/");

  return { success: true, message: "Homepage selections saved successfully." };
}
