
import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import { AddToCartButton } from "@/components/cart-controls";
import WishlistButton from "@/components/wishlist-button";

function ProductCard({ product, initialSaved }) {
  return (
    <article className="reference-product-card">
      <div className="reference-product-image">
        <Link
          href={`/products/${product.slug}`}
          className="reference-product-image-link"
          aria-label={`View ${product.name}`}
        >
          {product.image?.url ? (
            <img
              src={product.image.url}
              alt={product.image.alt || product.name}
            />
          ) : (
            <div className="reference-product-placeholder">
              onionfrys.
            </div>
          )}
        </Link>

        <div className="reference-wishlist">
          <WishlistButton
            productId={product.id}
            initialSaved={initialSaved}
          />
        </div>
      </div>

      <div className="reference-product-info">
        <Link
          href={`/products/${product.slug}`}
          className="reference-product-name"
        >
          {product.name}
        </Link>

        <div className="reference-product-price">
          {formatPrice(product.price, product.currency)}
        </div>

        <AddToCartButton
          product={product}
          className="reference-add-button"
        />
      </div>
    </article>
  );
}

function ProductSection({
  title,
  subtitle,
  products,
  savedIds,
}) {
  if (!products.length) return null;

  return (
    <section className="reference-trending">
      <div className="reference-trending-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>

        <Link href="/products">
          View All Products <span>→</span>
        </Link>
      </div>

      <div className="reference-product-grid">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            initialSaved={savedIds.has(product.id)}
          />
        ))}
      </div>
    </section>
  );
}

export default function HomeProducts({
  products = [],
  savedProductIds = [],
}) {
  const savedIds = new Set(savedProductIds);

  const suggestions = products.slice(0, 4);

  const featured = products
    .filter((product) => product.is_featured)
    .slice(0, 4);

  const featuredIds = new Set(featured.map((product) => product.id));

  const trending = products
    .filter((product) => !featuredIds.has(product.id))
    .slice(0, 4);

  const usedIds = new Set([
    ...suggestions.map((product) => product.id),
    ...featured.map((product) => product.id),
    ...trending.map((product) => product.id),
  ]);

  const crowdFavourites = products
    .filter((product) => !usedIds.has(product.id))
    .slice(0, 4);

  return (
    <>
      <ProductSection
        title="OnionFrys Suggestions"
        subtitle="A few things we think you'll love."
        products={suggestions}
        savedIds={savedIds}
      />

      <ProductSection
        title="Featured Finds"
        subtitle="Handpicked products from OnionFrys."
        products={featured}
        savedIds={savedIds}
      />

      <ProductSection
        title="Trending Picks"
        subtitle="More things worth checking out."
        products={trending}
        savedIds={savedIds}
      />

      <ProductSection
        title="Crowd Favourites"
        subtitle="Discover more from our collection."
        products={crowdFavourites}
        savedIds={savedIds}
      />
    </>
  );
}
