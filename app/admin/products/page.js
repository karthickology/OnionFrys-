
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function formatPrice(price, currency = "AED") {
  return new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency,
  }).format(Number(price || 0));
}

export default async function AdminProductsPage() {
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

  const { data: products, error } = await supabase
    .from("products")
    .select(`
      id,
      name,
      slug,
      price,
      currency,
      status,
      is_featured,
      product_images (
        storage_path,
        sort_order
      )
    `)
    .order("created_at", { ascending: false });

  const productList = (products || []).map((product) => {
    const images = [...(product.product_images || [])].sort(
      (a, b) => (a.sort_order || 0) - (b.sort_order || 0)
    );

    const firstImage = images[0];

    const imageUrl = firstImage
      ? supabase.storage
          .from("product-images")
          .getPublicUrl(firstImage.storage_path).data.publicUrl
      : null;

    return {
      ...product,
      imageUrl,
    };
  });

  const totalProducts = productList.length;

  const publishedProducts = productList.filter(
    (product) => product.status === "published"
  ).length;

  const draftProducts = productList.filter(
    (product) => product.status === "draft"
  ).length;

  const featuredProducts = productList.filter(
    (product) => product.is_featured
  ).length;

  return (
    <main className="admin-products-page">

      <div className="admin-products-header">
        <div>
          <span className="eyebrow">WORKSPACE / CATALOGUE</span>
          <h1>Products</h1>
          <p>Manage your product catalogue and storefront listings.</p>
        </div>

        <Link
          href="/admin/products/new"
          className="button primary"
        >
          + Add new product
        </Link>
      </div>

      <section className="admin-products-stats">
        <div className="admin-products-stat">
          <span>Total products</span>
          <strong>{totalProducts}</strong>
        </div>

        <div className="admin-products-stat">
          <span>Published</span>
          <strong>{publishedProducts}</strong>
        </div>

        <div className="admin-products-stat">
          <span>Drafts</span>
          <strong>{draftProducts}</strong>
        </div>

        <div className="admin-products-stat">
          <span>Featured</span>
          <strong>{featuredProducts}</strong>
        </div>
      </section>

      <section className="admin-products-table-section">

        <div className="admin-products-table-heading">
          <div>
            <h2>Product catalogue</h2>
            <p>{totalProducts} products in your catalogue</p>
          </div>
        </div>

        {error ? (
          <div className="catalog-notice" role="alert">
            Unable to load products: {error.message}
          </div>
        ) : productList.length === 0 ? (
          <div className="admin-products-empty">
            <h3>No products yet</h3>
            <p>Create your first product to start building your catalogue.</p>

            <Link
              href="/admin/products/new"
              className="button primary"
            >
              Add your first product
            </Link>
          </div>
        ) : (
          <div className="admin-products-table-wrap">
            <table className="admin-products-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Featured</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {productList.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="admin-products-product-cell">

                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="admin-products-thumbnail"
                          />
                        ) : (
                          <div className="admin-products-thumbnail admin-products-no-image">
                            <span>OF</span>
                          </div>
                        )}

                        <div>
                          <strong>{product.name}</strong>
                          <span>/{product.slug}</span>
                        </div>

                      </div>
                    </td>

                    <td className="admin-products-price">
                      {formatPrice(product.price, product.currency)}
                    </td>

                    <td>
                      <span
                        className={`admin-products-status ${
                          product.status === "published"
                            ? "is-published"
                            : "is-draft"
                        }`}
                      >
                        {product.status}
                      </span>
                    </td>

                    <td>
                      {product.is_featured ? (
                        <span className="admin-products-featured">
                          ★ Featured
                        </span>
                      ) : (
                        <span className="admin-products-muted">—</span>
                      )}
                    </td>

                    <td>
                      <Link
                        href={`/admin/products/${product.slug}`}
                        className="admin-products-edit-link"
                      >
                        Edit description →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </section>
    </main>
  );
}
