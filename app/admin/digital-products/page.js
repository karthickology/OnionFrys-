
import "./digital-admin.css";

import Link from "next/link";
import { redirect } from "next/navigation";
import { requireDigitalAdmin } from "@/lib/digital/admin";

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
    .select(
      "id, title, slug, product_type, price, currency, status, created_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    console.error("DIGITAL PRODUCTS QUERY ERROR:", error);

    throw new Error(
      `Unable to load digital products: ${error.message}`
    );
  }

  const allProducts = products || [];

  const published = allProducts.filter(
    (item) => item.status === "published"
  );

  const drafts = allProducts.filter(
    (item) => item.status === "draft"
  );

  const external = allProducts.filter(
    (item) => item.product_type === "external"
  );

  return (
    <main className="digital-admin-page">
      <header className="digital-admin-page-header">
        <div>
          <span>ONIONFRYS ADMIN</span>
          <h1>Digital products</h1>
          <p>
            Manage digital products and external seller listings.
          </p>
        </div>

        <Link
          href="/admin/digital-products/new"
          className="digital-admin-primary-button"
        >
          + Add product
        </Link>
      </header>

      <section className="digital-admin-stats">
        <article>
          <span>Total products</span>
          <strong>{allProducts.length}</strong>
        </article>

        <article>
          <span>Published</span>
          <strong>{published.length}</strong>
        </article>

        <article>
          <span>Drafts</span>
          <strong>{drafts.length}</strong>
        </article>

        <article>
          <span>External products</span>
          <strong>{external.length}</strong>
        </article>
      </section>

      <section className="digital-admin-table-section">
        <div className="digital-admin-table-heading">
          <h2>All products</h2>
          <span>{allProducts.length} products</span>
        </div>

        {allProducts.length === 0 ? (
          <div className="digital-admin-empty">
            <h3>No digital products yet</h3>
            <p>Create your first digital or external product.</p>

            <Link href="/admin/digital-products/new">
              Add your first product
            </Link>
          </div>
        ) : (
          <div className="digital-admin-table-scroll">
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
                      <strong>{product.title}</strong>
                      <small>/{product.slug}</small>
                    </td>

                    <td>
                      {product.product_type === "external"
                        ? "External"
                        : "Digital"}
                    </td>

                    <td>
                      {product.currency}{" "}
                      {Number(product.price).toFixed(2)}
                    </td>

                    <td>
                      <span
                        className={`digital-admin-status ${product.status}`}
                      >
                        {product.status}
                      </span>
                    </td>

                    <td>
                      {new Date(
                        product.created_at
                      ).toLocaleDateString()}
                    </td>

                    <td>
                      <Link
                        href={`/admin/digital-products/${product.id}`}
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
