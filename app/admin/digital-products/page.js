
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireDigitalAdmin } from "@/lib/digital/admin";
import "./digital-admin.css";

export const metadata = {
  title: "Digital Products | OnionFrys Admin",
};

export default async function DigitalProductsAdminPage() {
  const auth = await requireDigitalAdmin();

  if (!auth.ok) {
    redirect("/login");
  }

  const { data: products, error } = await auth.supabase
    .from("digital_products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("DIGITAL PRODUCTS QUERY ERROR:", error);
    throw new Error(`Unable to load digital products: ${error.message}`);
  }

  const allProducts = products || [];

  const published = allProducts.filter(
    (product) => product.status === "published"
  ).length;

  const drafts = allProducts.filter(
    (product) => product.status === "draft"
  ).length;

  const external = allProducts.filter(
    (product) =>
      product.product_type === "external" ||
      product.product_type === "affiliate"
  ).length;

  return (
    <main className="digital-admin">
      <div className="digital-admin-header">
        <div>
          <p className="digital-admin-eyebrow">DIGITAL COMMERCE</p>
          <h1>Digital Products</h1>
          <p>Manage your digital catalogue and external products.</p>
        </div>

        <Link
          href="/admin/digital-products/new"
          className="digital-admin-primary-button"
        >
          + Add Product
        </Link>
      </div>

      <section className="digital-admin-stats">
        <div className="digital-admin-stat">
          <span>Total Products</span>
          <strong>{allProducts.length}</strong>
        </div>

        <div className="digital-admin-stat">
          <span>Published</span>
          <strong>{published}</strong>
        </div>

        <div className="digital-admin-stat">
          <span>Drafts</span>
          <strong>{drafts}</strong>
        </div>

        <div className="digital-admin-stat">
          <span>External Products</span>
          <strong>{external}</strong>
        </div>
      </section>

      <section className="digital-admin-table-section">
        <div className="digital-admin-section-header">
          <div>
            <h2>All Products</h2>
            <p>Your digital product catalogue</p>
          </div>
        </div>

        {allProducts.length === 0 ? (
          <div className="digital-admin-empty">
            <h3>No products yet</h3>
            <p>Add your first digital or external product.</p>
            <Link href="/admin/digital-products/new">
              Create your first product
            </Link>
          </div>
        ) : (
          <div className="digital-admin-table-wrapper">
            <table className="digital-admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Type</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {allProducts.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <strong>{product.name}</strong>
                      <small>/{product.slug}</small>
                    </td>

                    <td>{product.product_type || "digital"}</td>

                    <td>
                      {product.currency || "AED"}{" "}
                      {Number(product.price || 0).toFixed(2)}
                    </td>

                    <td>
                      <span
                        className={`digital-admin-status ${product.status}`}
                      >
                        {product.status}
                      </span>
                    </td>

                    <td>
                      {product.created_at
                        ? new Date(product.created_at).toLocaleDateString()
                        : "—"}
                    </td>

                    <td>
                      <Link
                        href={`/admin/digital-products/${product.id}`}
                        className="digital-admin-edit-link"
                      >
                        Edit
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
