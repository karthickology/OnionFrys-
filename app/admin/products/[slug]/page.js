
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminProductDescriptionForm from "@/components/admin-product-description-form";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }) {
  const { slug } = await params;
  const supabase = await createClient();

  if (!supabase) redirect("/login?next=/admin/products");

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/admin/products");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) redirect("/admin");

  const { data: product, error } = await supabase
    .from("products")
    .select(`
      id,
      name,
      slug,
      description,
      seo_title,
      seo_description,
      product_images (
        id,
        storage_path,
        alt_text,
        sort_order
      )
    `)
    .eq("slug", slug)
    .maybeSingle();

  if (error || !product) notFound();

  const images = (product.product_images || [])
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((image) => {
      const { data } = supabase.storage
        .from("product-images")
        .getPublicUrl(image.storage_path);

      return {
        id: image.id,
        url: data.publicUrl,
        alt_text: image.alt_text || "",
        sort_order: image.sort_order ?? 0,
      };
    });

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
            <div className="eyebrow">CATALOGUE / EDIT PRODUCT</div>
            <h1 className="admin-title">Edit product</h1>
            <p className="muted">
              Manage product information, search appearance and image descriptions.
            </p>
          </div>

          <Link href="/admin/products" className="admin-product-back-link">
            ← Back to products
          </Link>
        </div>

        <div className="admin-product-current-item">
          <div className="admin-product-current-avatar">
            {product.name.charAt(0).toUpperCase()}
          </div>

          <div>
            <span>EDITING PRODUCT</span>
            <h2>{product.name}</h2>
            <p>/{product.slug}</p>
          </div>
        </div>

        <AdminProductDescriptionForm
          product={{
            ...product,
            images,
          }}
        />
      </section>
    </main>
  );
}
