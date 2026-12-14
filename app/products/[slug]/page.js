
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getProductBySlug,
  getRelatedProducts,
} from "@/lib/catalog";
import { formatPrice } from "@/lib/format-price";
import { createClient } from "@/lib/supabase/server";
import {
  AddToCartButton,
  CartLink,
} from "@/components/cart-controls";
import WishlistButton from "@/components/wishlist-button";
import ProductImageGallery from "@/components/product-image-gallery";
import { ProductViewTracker } from "@/components/product-view-tracker";
import { ExperimentDescription } from "@/components/experiment-description";
import "./product-detail.css";

async function getPhysicalProductExperiment(productId) {
  const supabase = await createClient();

  if (!supabase) return null;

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
    .eq("product_type", "physical")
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
  const product = await getProductBySlug(slug);

  if (!product) {
    return {
      title: "Product Not Found",
      robots: { index: false, follow: false },
    };
  }

  const rawDescription =
    product.seo_description ||
    product.description ||
    `Discover ${product.name} at OnionFrys. Explore product details and pricing.`;

  const description = String(rawDescription)
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);

  const seoTitle = product.seo_title || product.name;

  return {
    title: seoTitle,
    description,

    alternates: {
      canonical: `/products/${slug}`,
    },

    openGraph: {
      title: `${seoTitle} | OnionFrys`,
      description,
      url: `https://onionfrys.store/products/${slug}`,
      type: "website",
      images: product.image?.url
        ? [
            {
              url: product.image.url,
              alt: product.image.alt || product.name,
            },
          ]
        : undefined,
    },

    twitter: {
      card: product.image?.url ? "summary_large_image" : "summary",
      title: `${seoTitle} | OnionFrys`,
      description,
      images: product.image?.url ? [product.image.url] : undefined,
    },

    robots: {
      index: true,
      follow: true,
    },
  };
}

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) notFound();

  const [relatedProducts, supabase, experiment] = await Promise.all([
    getRelatedProducts(product.id),
    createClient(),
    getPhysicalProductExperiment(product.id),
  ]);

  let initialSaved = false;

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: savedItem } = await supabase
        .from("wishlist_items")
        .select("id")
        .eq("user_id", user.id)
        .eq("product_id", product.id)
        .maybeSingle();

      initialSaved = Boolean(savedItem);
    }
  }

  const inStock = product.stock !== null && product.stock > 0;

  const hasDiscount =
    product.compare_at_price &&
    Number(product.compare_at_price) > Number(product.price);

  const savings = hasDiscount
    ? Number(product.compare_at_price) - Number(product.price)
    : 0;

  const fallbackIcon =
    product.categoryNames[0] === "Apparel"
      ? "👕"
      : product.categoryNames[0] === "Desk & Tech"
        ? "🖥️"
        : "🥔";

  return (
    <main className="catalog-page product-page">
      <ProductViewTracker
        product={product}
        experiment={experiment}
      />

      <header className="catalog-topbar">
        <Link className="catalog-brand" href="/">
          onion<span>frys.</span>
        </Link>

        <nav>
          <Link href="/">Home</Link>
          <Link href="/products">Shop</Link>
          <Link href="/digital">Digital</Link>
          <Link href="/compare">Compare</Link>
          <Link href="/account">Account</Link>
          <Link href="/account/wishlist">Wishlist</Link>
          <CartLink />
        </nav>
      </header>

      <div className="product-detail-wrap">
        <div className="product-breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/products">Products</Link>
          <span>/</span>
          <span>{product.name}</span>
        </div>

        <section className="product-detail-layout">
          <div className="product-detail-gallery-column">
            <ProductImageGallery
              images={product.images ?? (product.image ? [product.image] : [])}
              productName={product.name}
              fallbackIcon={fallbackIcon}
              isFeatured={product.is_featured}
            />
          </div>

          <div className="product-detail-info">
            <div className="catalog-eyebrow">
              {product.categoryNames.join(" / ") || "ONIONFRYS COLLECTION"}
            </div>

            {product.is_featured && (
              <span className="product-featured detail-featured">
                Featured item
              </span>
            )}

            <h1>{product.name}</h1>

            <div className="product-detail-price">
              <strong>{formatPrice(product.price, product.currency)}</strong>

              {hasDiscount && (
                <>
                  <del>
                    {formatPrice(product.compare_at_price, product.currency)}
                  </del>
                  <span className="product-savings">
                    Save {formatPrice(savings, product.currency)}
                  </span>
                </>
              )}
            </div>

            <ExperimentDescription
              product={product}
              experiment={experiment}
            />

            <div className="product-detail-benefits">
              <div>
                <span>01</span>
                <p>Transparent pricing</p>
              </div>
              <div>
                <span>02</span>
                <p>Live stock availability</p>
              </div>
              <div>
                <span>03</span>
                <p>Secure account-based ordering</p>
              </div>
            </div>

            <div className="product-stock-panel">
              <div
                className={`product-stock ${
                  inStock ? "available" : "unavailable"
                }`}
              >
                <span />
                {product.stock === null
                  ? "Availability information unavailable"
                  : inStock
                    ? `${product.stock} available`
                    : "Currently out of stock"}
              </div>

              {product.sku && (
                <span className="product-sku">SKU: {product.sku}</span>
              )}
            </div>

            <div className="product-purchase-actions">
              <AddToCartButton
                product={product}
                experiment={experiment}
                className="product-detail-cta"
              />

              <WishlistButton
                productId={product.id}
                initialSaved={initialSaved}
              />
            </div>

            <div className="product-detail-trust">
              <div>
                <span>✓</span>
                <p>Stock availability is checked before your order is placed</p>
              </div>
              <div>
                <span>✓</span>
                <p>Your order details are confirmed before submission</p>
              </div>
            </div>

            <Link className="catalog-back-link" href="/products">
              ← Continue exploring products
            </Link>
          </div>
        </section>

        {relatedProducts.length > 0 && (
          <section className="related-products-section">
            <div className="related-products-heading">
              <span className="catalog-eyebrow">YOU MIGHT ALSO LIKE</span>
              <h2>Related products.</h2>
              <p>More things worth exploring.</p>
            </div>

            <div className="product-grid">
              {relatedProducts.map((relatedProduct) => (
                <article className="product-card" key={relatedProduct.id}>
                  <Link
                    className="product-image-wrap"
                    href={`/products/${relatedProduct.slug}`}
                  >
                    {relatedProduct.image?.url ? (
                      <img
                        src={relatedProduct.image.url}
                        alt={
                          relatedProduct.image.alt || relatedProduct.name
                        }
                      />
                    ) : (
                      <div className="product-image-placeholder">
                        <span>🛍️</span>
                        <small>ONIONFRYS OBJECT</small>
                      </div>
                    )}

                    {relatedProduct.is_featured && (
                      <span className="product-featured">Featured</span>
                    )}
                  </Link>

                  <div className="product-card-body">
                    <div className="product-card-category">
                      {relatedProduct.categoryNames.join(" · ") || "OnionFrys"}
                    </div>

                    <Link
                      href={`/products/${relatedProduct.slug}`}
                      className="product-card-title"
                    >
                      {relatedProduct.name}
                    </Link>

                    <div className="product-card-bottom">
                      <strong>
                        {formatPrice(
                          relatedProduct.price,
                          relatedProduct.currency
                        )}
                      </strong>

                      <Link
                        className="product-view-link"
                        href={`/products/${relatedProduct.slug}`}
                      >
                        View item ↗
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>

      <footer className="catalog-footer">
        <span>onionfrys. — Essentials for everyday.</span>

        <nav>
          <Link href="/">Home</Link>
          <Link href="/digital">Digital Products</Link>
          <Link href="/account">Account</Link>
          <Link href="/account/wishlist">Wishlist</Link>
          <Link href="/cart">Cart</Link>
        </nav>
      </footer>
    </main>
  );
}
