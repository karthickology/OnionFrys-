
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
import { ProductViewTracker } from "@/components/product-view-tracker";
import { ExperimentDescription } from "@/components/experiment-description";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) notFound();

  const [relatedProducts, supabase] = await Promise.all([
    getRelatedProducts(product.id),
    createClient(),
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

  return (
    <main className="catalog-page product-page">
      <ProductViewTracker product={product} />

      <header className="catalog-topbar">
        <Link className="catalog-brand" href="/">
          onion<span>frys.</span>
        </Link>

        <nav>
          <Link href="/products">All products</Link>
          <Link href="/account">My account</Link>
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

        <section className="product-detail">
          <div className="product-detail-image">
            {product.image?.url ? (
              <img
                src={product.image.url}
                alt={product.image.alt || product.name}
              />
            ) : (
              <div className="product-image-placeholder detail-placeholder">
                <span>
                  {product.categoryNames[0] === "Apparel"
                    ? "👕"
                    : product.categoryNames[0] === "Desk & Tech"
                      ? "🖥️"
                      : "🥔"}
                </span>
                <small>ONIONFRYS OBJECT</small>
              </div>
            )}

            {product.is_featured && (
              <span className="product-image-badge">
                Featured product
              </span>
            )}
          </div>

          <div className="product-detail-info">
            <div className="catalog-eyebrow">
              {product.categoryNames.join(" / ") ||
                "ONIONFRYS COLLECTION"}
            </div>

            {product.is_featured && (
              <span className="product-featured detail-featured">
                Featured item
              </span>
            )}

            <h1>{product.name}</h1>

            <div className="product-detail-price">
              <strong>
                {formatPrice(product.price, product.currency)}
              </strong>

              {hasDiscount && (
                <>
                  <del>
                    {formatPrice(
                      product.compare_at_price,
                      product.currency
                    )}
                  </del>
                  <span className="product-savings">
                    Save {formatPrice(savings, product.currency)}
                  </span>
                </>
              )}
            </div>

            <ExperimentDescription product={product} />

            <div className="product-detail-benefits">
              <div>
                <span>01</span>
                <p>Clear product pricing</p>
              </div>
              <div>
                <span>02</span>
                <p>Inventory checked at checkout</p>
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
                  ? "Inventory not configured"
                  : inStock
                    ? `${product.stock} available`
                    : "Currently out of stock"}
              </div>

              {product.sku && (
                <span className="product-sku">
                  SKU: {product.sku}
                </span>
              )}
            </div>

            <div className="product-purchase-actions">
              <AddToCartButton
                product={product}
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
                <p>Demo checkout with no real payment collection</p>
              </div>
              <div>
                <span>✓</span>
                <p>Final stock and pricing verified at checkout</p>
              </div>
            </div>

            <Link className="catalog-back-link" href="/products">
              ← Continue exploring products
            </Link>
          </div>
        </section>

        {/* Related products */}
        {relatedProducts.length > 0 && (
          <section className="related-products-section">
            <div className="related-products-heading">
              <span className="catalog-eyebrow">
                YOU MIGHT ALSO LIKE
              </span>
              <h2>Related products.</h2>
              <p>More things worth exploring.</p>
            </div>

            <div className="product-grid">
              {relatedProducts.map((relatedProduct) => (
                <article
                  className="product-card"
                  key={relatedProduct.id}
                >
                  <Link
                    className="product-image-wrap"
                    href={`/products/${relatedProduct.slug}`}
                  >
                    {relatedProduct.image?.url ? (
                      <img
                        src={relatedProduct.image.url}
                        alt={
                          relatedProduct.image.alt ||
                          relatedProduct.name
                        }
                      />
                    ) : (
                      <div className="product-image-placeholder">
                        <span>🛍️</span>
                        <small>ONIONFRYS OBJECT</small>
                      </div>
                    )}

                    {relatedProduct.is_featured && (
                      <span className="product-featured">
                        Featured
                      </span>
                    )}
                  </Link>

                  <div className="product-card-body">
                    <div className="product-card-category">
                      {relatedProduct.categoryNames.join(" · ") ||
                        "OnionFrys"}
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
        <span>onionfrys. — Growth Engineering sandbox</span>
        <Link href="/products">Explore more</Link>
      </footer>
    </main>
  );
}
