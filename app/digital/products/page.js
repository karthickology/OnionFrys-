
import Link from "next/link";
import { createDigitalServerClient } from "@/lib/digital/supabase";

export default async function DigitalProductsPage({ searchParams }) {
  const params = await searchParams;
  const collectionSlug = params?.collection;

  const supabase = await createDigitalServerClient();

  const { data: collections } = await supabase
    .from("digital_collections")
    .select("id, name, slug")
    .eq("is_active", true)
    .order("sort_order");

  let collectionId = null;

  if (collectionSlug) {
    const collection = (collections || []).find(
      (item) => item.slug === collectionSlug
    );

    collectionId = collection?.id || null;
  }

  let query = supabase
    .from("digital_products")
    .select("*")
    .eq("status", "published")
    .order("sort_order");

  if (collectionSlug) {
    if (collectionId) {
      query = query.eq("collection_id", collectionId);
    } else {
      query = query.eq("id", "00000000-0000-0000-0000-000000000000");
    }
  }

  const { data: products, error } = await query;

  if (error) {
    return (
      <main className="digital-container digital-section">
        <h1>Products are temporarily unavailable.</h1>
        <Link href="/digital">Return to Digital Home</Link>
      </main>
    );
  }

  const activeCollection = (collections || []).find(
    (item) => item.slug === collectionSlug
  );

  return (
    <main className="digital-container digital-section">
      <nav className="digital-breadcrumb" aria-label="Breadcrumb">
        <Link href="/digital">Digital Home</Link>
        <span>/</span>
        <span aria-current="page">Digital Products</span>
        {activeCollection && (
          <>
            <span>/</span>
            <span aria-current="page">{activeCollection.name}</span>
          </>
        )}
      </nav>

      <span className="digital-eyebrow">ONIONFRYS DIGITAL</span>

      <h1 className="digital-page-title">
        {activeCollection?.name || "Digital products"}
      </h1>

      <p className="digital-page-description">
        Discover resources, templates, creative assets and useful tools.
      </p>

      <nav className="digital-filter-list" aria-label="Product collections">
        <Link
          href="/digital/products"
          className={!collectionSlug ? "active" : ""}
        >
          All products
        </Link>

        {(collections || []).map((collection) => (
          <Link
            href={`/digital/products?collection=${collection.slug}`}
            key={collection.id}
            className={
              collection.slug === collectionSlug ? "active" : ""
            }
          >
            {collection.name}
          </Link>
        ))}
      </nav>

      {products?.length ? (
        <div className="digital-product-grid">
          {products.map((product) => (
            <Link
              href={`/digital/${product.slug}`}
              className="digital-product-card"
              key={product.id}
            >
              <div className="digital-product-image">
                {product.cover_image_url ? (
                  <img
                    src={product.cover_image_url}
                    alt={product.title}
                  />
                ) : (
                  <div className="digital-image-placeholder">
                    DIGITAL
                  </div>
                )}
              </div>

              <div className="digital-product-info">
                <h3>{product.title}</h3>
                <p>{product.subtitle || product.summary}</p>

                <strong>
                  {product.product_type === "external"
                    ? "Visit seller"
                    : `${product.currency} ${Number(product.price).toFixed(2)}`}
                </strong>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="digital-empty">
          <h2>No products found</h2>
          <p>Try another collection or view all products.</p>
          <Link href="/digital/products">View all products</Link>
        </div>
      )}
    </main>
  );
}
