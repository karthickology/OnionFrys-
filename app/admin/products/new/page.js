
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminProductForm from "@/components/admin-product-form";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const supabase = await createClient();

  if (!supabase) {
    redirect("/login?next=/admin/products/new");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin/products/new");
  }

  const { data: isAdmin } = await supabase.rpc("is_admin");

  if (isAdmin !== true) {
    redirect("/admin");
  }

  return (
    <main className="site-shell admin-product-editor-page">
      <header className="topbar">
        <Link className="brand" href="/">
          onion<span>frys.</span>
        </Link>

        <nav className="nav">
          <Link href="/admin/products">Product catalogue</Link>
          <Link href="/admin">Admin dashboard</Link>
        </nav>
      </header>

      <section className="admin-product-editor-wrap">
        <div className="admin-product-editor-top">
          <div>
            <div className="eyebrow">CATALOGUE / NEW PRODUCT</div>
            <h1 className="admin-title">Add new product</h1>
            <p className="muted">
              Create a product and prepare it for your storefront.
            </p>
          </div>

          <Link
            href="/admin/products"
            className="admin-product-back-link"
          >
            ← Back to products
          </Link>
        </div>

        <div className="admin-product-editor-intro">
          <div>
            <span className="pill">PRODUCT SETUP</span>
            <h2>Product details</h2>
            <p>
              Add the essential information, pricing and publication settings.
            </p>
          </div>
        </div>

        <AdminProductForm />
      </section>
    </main>
  );
}
