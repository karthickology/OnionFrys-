
import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import WishlistButton from "@/components/wishlist-button";
import { AddToCartButton } from "@/components/cart-controls";

function ProductCard({ product, initialSaved }) {
  const price = Number(product.price);
  const comparePrice = Number(product.compare_at_price);

  const hasDiscount =
    product.compare_at_price != null &&
    Number.isFinite(comparePrice) &&
    comparePrice > price;

  const currency = product.currency || "USD";

  return (
    <article className="home-product-card of-clean-product-card">
      <div className="home-product-image of-clean-product-image">
        <Link
          href={`/products/${product.slug}`}
          className="of-clean-product-image-link"
          aria-label={`View ${product.name}`}
        >
          {product.image?.url ? (
            <img
              src={product.image.url}
              alt={product.image.alt || product.name}
            />
          ) : (
            <div className="home-product-placeholder">
              <span className="home-product-placeholder-mark">
                onion<span>frys.</span>
              </span>
              <span className="home-product-placeholder-caption">
                SOMETHING DIFFERENT
              </span>
            </div>
          )}
        </Link>

        {hasDiscount && (
          <span className="home-product-badge">
            SPECIAL PRICE
          </span>
        )}

        <div className="of-clean-wishlist">
          <WishlistButton
            productId={product.id}
            initialSaved={initialSaved}
          />
        </div>
      </div>

      <div className="home-product-info of-clean-product-info">
        <Link
          href={`/products/${product.slug}`}
          className="of-clean-product-name"
        >
          {product.name}
        </Link>

        <div className="of-clean-price-row">
          <strong>
            {formatPrice(price, currency)}
          </strong>

          {hasDiscount && (
            <del>
              {formatPrice(comparePrice, currency)}
            </del>
          )}
        </div>

        <AddToCartButton
          product={product}
          className="of-clean-add-button"
        />
      </div>
    </article>
  );
}

function ProductGrid({
  products = [],
  savedIds,
}) {
  return (
    <div className="home-product-grid">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          initialSaved={savedIds.has(product.id)}
        />
      ))}
    </div>
  );
}

export default function HomeProducts({
  products = [],
  categories = [],
  savedProductIds = [],
}) {
  const savedIds = new Set(savedProductIds);

  return (
    <>
      <section className="home-section home-drop-section">
        <div className="home-section-heading">
          <div>
            <span className="home-section-eyebrow">
              THE LATEST EDIT
            </span>
            <h2>
              Just dropped<span>.</span>
            </h2>
          </div>

          <Link href="/products">
            View all products ↗
          </Link>
        </div>

        {products.length > 0 ? (
          <ProductGrid
            products={products.slice(0, 6)}
            savedIds={savedIds}
          />
        ) : (
          <p>New products are coming soon.</p>
        )}
      </section>

      <div
        className="home-brand-strip"
        aria-label="OnionFrys brand message"
      >
        <span>GOOD THINGS.</span>
        <i>✳</i>
        <span>ODD ENERGY.</span>
        <i>✳</i>
        <span>FIND YOUR DIFFERENT.</span>
        <i>✳</i>
        <span>ONIONFRYS.</span>
      </div>

      {categories.length > 0 && (
        <section className="home-section home-vibe-section">
          <div className="home-section-heading">
            <div>
              <span className="home-section-eyebrow">
                EXPLORE YOUR STYLE
              </span>
              <h2>
                Find your vibe<span>.</span>
              </h2>
            </div>

            <Link href="/products">
              All collections ↗
            </Link>
          </div>

          <div className="home-vibe-grid">
            {categories.map((category, index) => (
              <Link
                key={category.id}
                href={`/products?category=${encodeURIComponent(
                  category.slug
                )}`}
                className={`home-vibe-card home-vibe-${index % 4}`}
              >
                <span className="home-vibe-number">
                  0{index + 1}
                </span>

                <span className="home-vibe-name">
                  {category.name}
                </span>

                <span className="home-vibe-arrow">↗</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="home-campaign-banner">
        <div>
          <span>GOOD THINGS. ODD ENERGY.</span>
          <h2>Different looks good on you.</h2>
          <Link href="/products">
            Find your next favourite ↗
          </Link>
        </div>

        <div className="home-campaign-symbol">O.</div>
      </section>

      <section className="home-story-section">
        <span className="home-section-eyebrow">
          A LITTLE ABOUT US
        </span>

        <h2>
          Not here to fit in.
          <br />
          Here to <em>stand out.</em>
        </h2>

        <p>
          Good things don't have to be ordinary. Discover something
          different with OnionFrys.
        </p>

        <Link href="/products">
          Explore OnionFrys ↗
        </Link>
      </section>
    </>
  );
}
