import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProductExperimentManager from "@/components/admin/product-experiment-manager";

export const dynamic = "force-dynamic";

export default async function AdminExperimentsPage() {
  const supabase = await createClient();

  if (!supabase) redirect("/login?next=/admin/experiments"); 

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/admin/experiments");

  const { data: isAdmin } = await supabase.rpc("is_admin");

  if (isAdmin !== true) redirect("/admin");

  const [
    { data: physicalProducts, error: physicalError },
    { data: digitalProducts, error: digitalError },
    { data: experiments, error: experimentsError },
  ] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, slug, status")
      .order("name"),

    supabase
      .from("digital_products")
      .select("id, title, slug, status")
      .order("title"),

    supabase
      .from("product_experiments")
      .select("*")
      .order("updated_at", { ascending: false }),
  ]);

  let variants = [];

  if (experiments?.length) {
    const { data } = await supabase
      .from("product_experiment_variants")
      .select("*")
      .in(
        "experiment_id",
        experiments.map((experiment) => experiment.id)
      )
      .order("sort_order", { ascending: true });

    variants = data || [];
  }

  const products = [
    ...(physicalProducts || []).map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      status: product.status,
      product_type: "physical",
    })),

    ...(digitalProducts || []).map((product) => ({
      id: product.id,
      name: product.title,
      slug: product.slug,
      status: product.status,
      product_type: "digital",
    })),
  ];

  const experimentList = (experiments || []).map((experiment) => ({
    ...experiment,
    variants: variants.filter(
      (variant) => variant.experiment_id === experiment.id
    ),
  }));

  return (
    <main className="admin-products-page">
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">GROWTH / EXPERIMENTATION</span>
          <h1 className="admin-title">A/B Testing</h1>
          <p className="muted">
            Create, publish and manage product experiments from your Admin.
          </p>
        </div>
      </div>

      {(physicalError || digitalError || experimentsError) && (
        <div className="catalog-notice" role="alert">
          Unable to load experiment data.{" "}
          {physicalError?.message ||
            digitalError?.message ||
            experimentsError?.message}
        </div>
      )}

      <ProductExperimentManager
        products={products}
        experiments={experimentList}
      />
    </main>
  );
}
