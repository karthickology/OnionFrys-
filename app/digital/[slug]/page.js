
import Link from "next/link";
import { notFound } from "next/navigation";
import { createDigitalServerClient } from "@/lib/digital/supabase";
import DigitalAddToCartButton from "@/components/digital-add-to-cart-button";

export default async function DigitalProductPage({ params }) {
  const { slug } = await params;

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

  if (error || !product) {
    notFound();
  }

  const gallery = Array.isArray(product.gallery)
    ? product.gallery
    : [];

  const images = [
    ...(product.cover_image_url
      ? [{ url: product.cover_image_url, alt: product.title }]
      : []),
    ...gallery
      .map((item) => ({
        url: typeof item === "string" ? item : item?.url,
        alt:
          typeof item === "string"
            ? product.title
            : item?.alt || product.title,
      }))
      .filter((item) => item.url),
  ];

  const isExternal = product.product_type === "external";

  return (
    <main className="digital-container digital-section">
      <nav className="digital-breadcrumb" aria-label="Breadcrumb">
        <Link href="/digital">Digital Home</Link>
        <span>/</span>
        <Link href="/digital/products">Digital Products</Link>
        <span>/</span>
        <span aria-current="page">{product.title}</span>
      </nav>

      <Link href="/digital/products" className="digital-back-link">
        ← Back to digital products
      </Link>

      <div className="digital-detail-grid">
        <div className="digital-detail-gallery">
          {images.length ? (
            images.map((image, index) => (
              <div
                className="digital-detail-image"
                key={`${image.url}-${index}`}
              >
                <img src={image.url} alt={image.alt} />
              </div>
            ))
          ) : (
            <div className="digital-image-placeholder digital-detail-placeholder">
              DIGITAL PRODUCT
            </div>
          )}
        </div>

        <div className="digital-detail-content">
          <span className="digital-eyebrow">
            {product.digital_collections?.name || "DIGITAL PRODUCT"}
          </span>

          <h1>{product.title}</h1>

          {product.subtitle && <h2>{product.subtitle}</h2>}

          {product.summary && <p>{product.summary}</p>}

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
            />
          )}

          {product.licence && (
            <p className="digital-licence">
              Licence: {product.licence}
            </p>
          )}

          {product.features?.length > 0 && (
            <section className="digital-detail-block">
              <h3>What you get</h3>
              <ul>
                {product.features.map((feature, index) => (
                  <li key={index}>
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
                    {typeof item === "string" ? item : item?.title}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      {product.description && (
        <section className="digital-description">
          <h2>About this product</h2>
          <p>{product.description}</p>
        </section>
      )}

      {product.faqs?.length > 0 && (
        <section className="digital-description">
          <h2>Frequently asked questions</h2>

          {product.faqs.map((faq, index) => (
            <details className="digital-faq" key={index}>
              <summary>
                {typeof faq === "string" ? faq : faq.question}
              </summary>

              <p>
                {typeof faq === "string" ? "" : faq.answer}
              </p>
            </details>
          ))}
        </section>
      )}
    </main>
  );
}
