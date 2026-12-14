
import Link from "next/link";
import { notFound } from "next/navigation";
import { createDigitalServerClient } from "@/lib/digital/supabase";
import DigitalAddToCartButton from "@/components/digital-add-to-cart-button";
import WishlistButton from "@/components/wishlist-button";
import { ProductViewTracker } from "@/components/product-view-tracker";
import { ExperimentDescription } from "@/components/experiment-description";

const BASE_URL = "https://onionfrys.store";

async function getDigitalProduct(slug) {
  const supabase = await createDigitalServerClient();

  const { data: product, error } = await supabase
    .from("digital_products")
    .select(`
      *,
      digital_collections (
        name,
        slug
      )
    `)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !product) return null;

  return product;
}

async function getDigitalProductExperiment(productId) {
  const supabase = await createDigitalServerClient();

  const { data: experiment, error } = await supabase
    .from("product_experiments")
    .select(`
      id,
      product_id,
      product_type,
      experiment_name,
      status,
      traffic_percentage
    `)
    .eq("product_id", productId)
    .eq("product_type", "digital")
    .eq("status", "running")
    .maybeSingle();

  if (error || !experiment) return null;

  const { data: variants, error: variantsError } = await supabase
    .from("product_experiment_variants")
    .select(`
      id,
      experiment_id,
      variant_key,
      variant_name,
      traffic_weight,
      is_control,
      content,
      sort_order
    `)
    .eq("experiment_id", experiment.id)
    .order("sort_order", { ascending: true });

  if (variantsError || !variants?.length) return null;

  return {
    ...experiment,
    variants,
  };
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getDigitalProduct(slug);

  if (!product) {
    return {
      title: "Digital Product Not Found",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const rawDescription =
    product.seo_description ||
    product.summary ||
    product.subtitle ||
    product.description ||
    `Discover ${product.title} at OnionFrys.`;

  const description = String(rawDescription)
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);

  const seoTitle = product.seo_title || product.title;
  const canonicalUrl = `${BASE_URL}/digital/${slug}`;

  return {
    title: seoTitle,
    description,

    alternates: {
      canonical: `/digital/${slug}`,
    },

    openGraph: {
      title: `${seoTitle} | OnionFrys`,
      description,
      url: canonicalUrl,
      siteName: "OnionFrys",
      type: "website",
      images: product.cover_image_url
        ? [
            {
              url: product.cover_image_url,
              alt: product.cover_image_alt || product.title,
            },
          ]
        : undefined,
    },

    twitter: {
      card: product.cover_image_url
        ? "summary_large_image"
        : "summary",
      title: seoTitle,
      description,
      images: product.cover_image_url
        ? [product.cover_image_url]
        : undefined,
    },

    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function DigitalProductPage({ params }) {
  const { slug } = await params;
  const product = await getDigitalProduct(slug);

  if (!product) notFound();

  const experiment = await getDigitalProductExperiment(product.id);

  const gallery = Array.isArray(product.gallery)
    ? product.gallery
    : [];

  const images = [
    ...(product.cover_image_url
      ? [
          {
            url: product.cover_image_url,
            alt: product.cover_image_alt || product.title,
          },
        ]
      : []),
    ...gallery
      .map((item) => ({
        url: typeof item === "string" ? item : item?.url,
        alt:
          typeof item === "string"
            ? product.title
            : item?.alt_text || item?.alt || product.title,
      }))
      .filter((item) => item.url),
  ];

  const isExternal = product.product_type === "external";

  return (
    <main className="digital-container digital-section digital-product-page">
      <ProductViewTracker
        product={product}
        experiment={experiment}
      />

      <nav className="digital-breadcrumb" aria-label="Breadcrumb">
        <Link href="/digital">Digital Home</Link>
        <span>/</span>
        <Link href="/digital/products">Digital Products</Link>
        <span aria-current="page">{product.title}</span>
      </nav>

      <Link href="/digital/products" className="digital-back-link">
        ← All digital products
      </Link>

      <section className="digital-detail-grid">
        <div className="digital-detail-gallery">
          {images.length > 0 ? (
            images.map((image, index) => (
              <div
                className={`digital-detail-image ${
                  index === 0 ? "digital-detail-image-main" : ""
                }`}
                key={`${image.url}-${index}`}
              >
                <img
                  src={image.url}
                  alt={image.alt}
                  loading={index === 0 ? "eager" : "lazy"}
                />
                {index === 0 && (
                  <span className="digital-image-index">
                    01 / {String(images.length).padStart(2, "0")}
                  </span>
                )}
              </div>
            ))
          ) : (
            <div className="digital-image-placeholder digital-detail-placeholder">
              DIGITAL PRODUCT
            </div>
          )}
        </div>

        <div className="digital-detail-content">
          <div className="digital-product-meta">
            <span className="digital-eyebrow">
              {product.digital_collections?.name || "DIGITAL COLLECTION"}
            </span>
            <span className="digital-product-type">
              {isExternal ? "CURATED FIND" : "DIGITAL DOWNLOAD"}
            </span>
          </div>

          <h1>{product.title}</h1>

          {product.subtitle && (
            <h2 className="digital-detail-subtitle">
              {product.subtitle}
            </h2>
          )}

          {product.summary && (
            <p className="digital-detail-summary">
              {product.summary}
            </p>
          )}

          <div className="digital-detail-purchase">
            {!isExternal && (
              <div className="digital-detail-price">
                {product.compare_at_price &&
                  Number(product.compare_at_price) > Number(product.price) && (
                    <del>
                      {product.currency}{" "}
                      {Number(product.compare_at_price).toFixed(2)}
                    </del>
                  )}

                <strong>
                  {product.currency} {Number(product.price).toFixed(2)}
                </strong>
              </div>
            )}

            <div className="digital-detail-actions">
              {isExternal ? (
                <Link
                  href={`/api/digital/outbound/${product.slug}`}
                  className="digital-button"
                >
                  Visit seller →
                </Link>
              ) : (
                <DigitalAddToCartButton
                  product={{
                    id: product.id,
                    title: product.title,
                    slug: product.slug,
                    price: product.price,
                    currency: product.currency,
                    cover_image_url: product.cover_image_url,
                  }}
                  experiment={experiment}
                />
              )}

              <WishlistButton productId={product.id} />
            </div>

            {product.licence && (
              <p className="digital-licence">
                <span>Licence</span>
                {product.licence}
              </p>
            )}
          </div>

          {product.features?.length > 0 && (
            <section className="digital-detail-block">
              <h3>What's included</h3>
              <ul>
                {product.features.map((feature, index) => (
                  <li key={index}>
                    <span className="digital-list-check">✓</span>
                    {typeof feature === "string"
                      ? feature
                      : feature?.title || feature?.name}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {product.requirements?.length > 0 && (
            <section className="digital-detail-block">
              <h3>Requirements</h3>
              <ul>
                {product.requirements.map((item, index) => (
                  <li key={index}>
                    <span className="digital-list-check">↗</span>
                    {typeof item === "string" ? item : item?.title}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </section>

      {product.description && (
        <section className="digital-description">
          <div className="digital-description-heading">
            <span className="digital-eyebrow">THE DETAILS</span>
            <h2>Made for your next idea.</h2>
          </div>

          <ExperimentDescription
            product={product}
            experiment={experiment}
          />
        </section>
      )}

      {product.faqs?.length > 0 && (
        <section className="digital-description digital-faq-section">
          <div className="digital-description-heading">
            <span className="digital-eyebrow">GOOD TO KNOW</span>
            <h2>Frequently asked questions</h2>
          </div>

          <div className="digital-faq-list">
            {product.faqs.map((faq, index) => (
              <details className="digital-faq" key={index}>
                <summary>
                  {typeof faq === "string" ? faq : faq.question}
                </summary>
                {typeof faq !== "string" && faq.answer && (
                  <p>{faq.answer}</p>
                )}
              </details>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
