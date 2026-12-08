
import { redirect } from "next/navigation";
import { requireDigitalAdmin } from "@/lib/digital/admin";
import DigitalHomepageManager from "@/components/admin/digital-homepage-manager";
import "../digital-products/digital-admin.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Digital Homepage | OnionFrys Admin",
};

export default async function DigitalHomepagePage() {
  const auth = await requireDigitalAdmin();

  if (!auth.ok) {
    redirect("/login");
  }

  const [{ data: products, error: productsError }, { data: sections, error: sectionsError }] =
    await Promise.all([
      auth.supabase
        .from("digital_products")
        .select("id, title, slug, cover_image_url, price, currency, status")
        .eq("status", "published")
        .order("sort_order", { ascending: true }),

      auth.supabase
        .from("digital_home_sections")
        .select("*")
        .order("sort_order", { ascending: true }),
    ]);

  if (productsError) {
    throw new Error(`Unable to load digital products: ${productsError.message}`);
  }

  if (sectionsError) {
    throw new Error(`Unable to load homepage sections: ${sectionsError.message}`);
  }

  return (
    <DigitalHomepageManager
      products={products || []}
      initialSections={sections || []}
    />
  );
}

