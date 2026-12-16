
import Link from "next/link";
import { createDigitalServerClient } from "@/lib/digital/supabase";

const BASE_URL = "https://onionfrys.store";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Digital Products & Creative Resources",
  description:
    "Explore digital resources, creative assets and useful products at OnionFrys. Discover tools and downloads designed to make everyday work easier.",

  alternates: {
    canonical: "/digital",
  },

  openGraph: {
    title: "Digital Products & Creative Resources | OnionFrys",
    description:
      "Discover useful digital resources, creative assets and products at OnionFrys.",
    url: `${BASE_URL}/digital`,
    siteName: "OnionFrys",
    type: "website",
  },

  twitter: {
    card: "summary",
    title: "Digital Products & Creative Resources | OnionFrys",
    description:
      "Explore useful digital resources and creative products at OnionFrys.",
  },

  robots: {
    index: true,
    follow: true,
  },
};

const SECTION_KEYS = [
  "made_for_your_space",
  "details_matter",
];

export default async function DigitalHomePage() {
  const supabase = await createDigitalServerClient();

  const [
    { data: collections, error: collectionsError },
    { data: sections, error: sectionsError },
    { data: products, error: productsError },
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
      .order("sort_order"),
  ]);

  if (collectionsError) throw new Error(collectionsError.message);
  if (sectionsError) throw new Error(sectionsError.message);
  if (productsError) throw new Error(productsError.message);

  const allProducts = products || [];

  const featuredSections = (sections || [])
    .filter((section) => SECTION_KEYS.includes(section.section_key))
    .map((section) => ({
      ...section,
      products: (section.product_ids || [])
        .map((id) => allProducts.find((product) => product.id === id))
        .filter(Boolean),
    }));

  return (
    <main>
      {/* Digital storefront hero */}
      <section className="digital-hero">
        <div className="digital-container">
          <span className="digital-eyebrow">
            THE DIGITAL COLLECTION
          </span>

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

      {/* Collections */}
      <section className="digital-section digital-container">
        <div className="digital-section-heading">
          <div>
            <span className="digital-eyebrow">EXPLORE</span>
            <h2>Browse collections</h2>
          </div>

          <Link href="/digital/products">
            View all products →
          </Link>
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

      {/* Admin-managed homepage sections */}
      {featuredSections.map((section) => (
        <section
          className="digital-section digital-container"
          key={section.id}
        >
          {section.cover_image_url && (
            <div style={{ marginBottom: "24px" }}>
              <img
                src={section.cover_image_url}
                alt={section.heading || "Digital collection"}
                style={{
                  display: "block",
                  width: "100%",
                  height: "auto",
                  maxHeight: "360px",
                  objectFit: "contain",
                  objectPosition: "center",
                  borderRadius: "12px",
                }}
              />
            </div>
          )}

          <div className="digital-section-heading">
            <div>
              {section.eyebrow && (
                <span className="digital-eyebrow">
                  {section.eyebrow}
                </span>
              )}

              <h2>{section.heading}</h2>

              {section.description && (
                <p>{section.description}</p>
              )}
            </div>

            {(section.button_text || section.button_url) && (
              <Link href={section.button_url || "/digital/products"}>
                {section.button_text || "View all products"} →
              </Link>
            )}
          </div>

          {/* Only products selected in the admin appear here */}
          {section.products.length > 0 && (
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
                        : `${product.currency || "AED"} ${Number(
                            product.price || 0
                          ).toFixed(2)}`}
                    </strong>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      ))}
    </main>
  );
}
