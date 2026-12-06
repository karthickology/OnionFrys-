
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCatalogue } from "@/lib/catalog";
import AdminHomepageManager from "@/components/admin-homepage-manager"; 

export const dynamic = "force-dynamic";

function getDefaultSelections(products) {
  const featured =
    products.find((product) => product.is_featured) || products[0];

  if (!featured) {
    return {
      featured_finds: [],
      explore_collection: [],
      best_of_onionfrys: [],
      made_for_your_space: [],
      new_at_onionfrys: [],
      details_matter: [],
    };
  }

  const remaining = products.filter(
    (product) => product.id !== featured.id
  );

  return {
    featured_finds: [featured.id],
    explore_collection: remaining.slice(0, 3).map((p) => p.id),
    best_of_onionfrys: remaining.slice(0, 6).map((p) => p.id),
    made_for_your_space: [
      (remaining[3] || remaining[0] || featured).id,
    ],
    new_at_onionfrys: remaining.slice(-2).map((p) => p.id),
    details_matter: [
      (remaining[4] || remaining[remaining.length - 1] || featured).id,
    ],
  };
}

export default async function AdminHomepagePage() {
  const supabase = await createClient();

  if (!supabase) redirect("/login?next=/admin/homepage");

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/admin/homepage");

  const { data: isAdmin } = await supabase.rpc("is_admin");

  if (isAdmin !== true) redirect("/admin");

  const { products = [] } = await getCatalogue({
    page: 1,
    pageSize: 100,
    sort: "featured",
  });

  const { data: savedRows, error } = await supabase
    .from("homepage_section_products")
    .select("section_key,product_id,sort_order")
    .order("sort_order", { ascending: true });

  if (error) {
    throw new Error(`Could not load homepage selections: ${error.message}`);
  }

  const initialSelections = getDefaultSelections(products);

  const grouped = {};

  for (const row of savedRows || []) {
    if (!grouped[row.section_key]) grouped[row.section_key] = [];
    grouped[row.section_key].push(row.product_id);
  }

  for (const [sectionKey, productIds] of Object.entries(grouped)) {
    initialSelections[sectionKey] = productIds;
  }

  return (
    <AdminHomepageManager
      products={products}
      initialSelections={initialSelections}
    />
  );
}
