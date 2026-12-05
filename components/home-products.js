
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

export default function HomeProducts({
  products = [],
  savedProductIds = [],
}) {
  const featuredProducts = products.slice(0, 4);
  const savedIds = new Set(savedProductIds);

  return (
    <section className="reference-trending">
      <div className="reference-trending-heading">
        <h2>Trending Picks</h2>
        <Link href="/products">View All Products <span>→</span></Link>
      </div>

      {featuredProducts.length > 0 ? (
        <div className="reference-product-grid">
          {featuredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              initialSaved={savedIds.has(product.id)}
            />
          ))}
        </div>
      ) : (
        <p className="reference-empty-products">
          New products are coming soon.
        </p>
      )}
    </section>
  );
}
