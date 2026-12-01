
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminProductDescriptionForm from "@/components/admin-product-description-form";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }) {
  const { slug } = await params;
  const supabase = await createClient();

  if (!supabase) {
    redirect("/login?next=/admin/products");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin/products");
  }

  const { data: isAdmin } = await supabase.rpc("is_admin");

  if (isAdmin !== true) {
    redirect("/admin");
  }

  const { data: product, error } = await supabase
    .from("products")
    .select("id, name, slug, description")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !product) {
    notFound();
  }

  return (
    <main className="site-shell">
      <header className="topbar">
        <Link className="brand" href="/">
          onion<span>frys.</span>
        </Link>

        <nav className="nav">
          <Link href="/admin/products">Product management</Link>
          <Link href="/admin">Admin dashboard</Link>
        </nav>
      </header>

      <section className="admin-wrap">
        <div className="eyebrow">
          ADMINISTRATION / CATALOGUE
        </div>

        <h1 className="admin-title">
          Edit product description
        </h1>

        <p className="muted">
          {product.name}
        </p>

        <AdminProductDescriptionForm product={product} />

        <p style={{ marginTop: "20px" }}>
          <Link href="/admin/products">
            ← Back to products
          </Link>
        </p>
      </section>
    </main>
  );
}
