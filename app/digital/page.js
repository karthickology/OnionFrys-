
import Link from "next/link";
import { createDigitalServerClient } from "@/lib/digital/supabase";

export default async function DigitalHomePage() {
  const supabase = await createDigitalServerClient(); 

  const [
    { data: collections }, 
    { data: sections },
    { data: products },
  ] = await Promise.all([
    supabase
      .from("digital_collections")
      .select("id, name, slug, description")
      .eq("is_active", true)
      .order("sort_order"),

    supabase
      .from("digital_home_sections")
      .select("*")
      .eq("is_visible", true)
      .order("sort_order"),

    supabase
      .from("digital_products")
      .select("*")
      .eq("status", "published")
      .order("sort_order")
      .limit(12),
  ]);

  const featuredSections = (sections || []).map((section) => {
    const selected = (section.product_ids || [])
      .map((id) => (products || []).find((product) => product.id === id))
      .filter(Boolean);

    return {
      ...section,
      products: selected.length
        ? selected
        : (products || []).slice(0, 4),
    };
  });

  return (
    <main>
      <section className="digital-hero">
        <div className="digital-container">
          <span className="digital-eyebrow">THE DIGITAL COLLECTION</span>

          <h1>
            Ideas, tools
            <br />
            and things worth keeping.
          </h1>

          <p>
            Discover useful digital resources, creative assets and
            products designed to make everyday work easier.
          </p>

          <Link href="/digital/products" className="digital-button">
            Explore digital products
          </Link>
        </div>
      </section>

      <section className="digital-section digital-container">
        <div className="digital-section-heading">
          <div>
            <span className="digital-eyebrow">EXPLORE</span>
            <h2>Browse collections</h2>
          </div>

          <Link href="/digital/products">View all products →</Link>
        </div>

        <div className="digital-collection-grid">
          {(collections || []).map((collection) => (
            <Link
              href={`/digital/products?collection=${collection.slug}`}
              className="digital-collection-card"
              key={collection.id}
            >
              <span>{collection.name}</span>
              <p>{collection.description}</p>
              <span className="digital-arrow">Explore →</span>
            </Link>
          ))}
        </div>
      </section>

      {featuredSections.map((section) => (
        <section
          className="digital-section digital-container"
          key={section.id}
        >
          <div className="digital-section-heading">
            <div>
              <span className="digital-eyebrow">THE COLLECTION</span>
              <h2>{section.heading}</h2>
            </div>

            <Link href="/digital/products">View all →</Link>
          </div>

          <div className="digital-product-grid">
            {section.products.map((product) => (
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
        </section>
      ))}
    </main>
  );
}
