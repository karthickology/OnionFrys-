
import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import { AddToCartButton } from "@/components/cart-controls";
import WishlistButton from "@/components/wishlist-button";

function ProductImage({ product, className = "" }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className={`of-apple-image ${className}`}
      aria-label={`View ${product.name}`}
    >
      {product.image?.url ? (
        <img
          src={product.image.url}
          alt={product.image.alt || product.name}
        />
      ) : (
        <div className="of-apple-placeholder">OnionFrys.</div>
      )}
    </Link>
  );
}

function SpotlightProduct({ product, initialSaved }) {
  return (
    <article className="of-apple-spotlight">
      <div className="of-apple-spotlight-image">
        <ProductImage product={product} />

        <div className="of-apple-wishlist">
          <WishlistButton
            productId={product.id}
            initialSaved={initialSaved}
          />
        </div>
      </div>

      <div className="of-apple-spotlight-content">
        <span className="of-apple-eyebrow">A GOOD PLACE TO START</span>

        <h2>{product.name}</h2>

        <p className="of-apple-description">
          {product.description ||
            "A thoughtful little find, picked to make everyday life better."}
        </p>

        <div className="of-apple-spotlight-price">
          {formatPrice(product.price, product.currency)}
        </div>

        <div className="of-apple-actions">
          <AddToCartButton
            product={product}
            className="of-apple-add-button"
          />

          <Link
            href={`/products/${product.slug}`}
            className="of-apple-learn-link"
          >
            Learn more →
          </Link>
        </div>
      </div>
    </article>
  );
}

function CollectionCard({ product, initialSaved }) {
  return (
    <article className="of-apple-card">
      <div className="of-apple-card-image-wrap">
        <ProductImage product={product} />

        <div className="of-apple-wishlist">
          <WishlistButton
            productId={product.id}
            initialSaved={initialSaved}
          />
        </div>
      </div>

      <div className="of-apple-card-content">
        <div>
          <h3>
            <Link href={`/products/${product.slug}`}>
              {product.name}
            </Link>
          </h3>

          <p>{formatPrice(product.price, product.currency)}</p>
        </div>

        <AddToCartButton
          product={product}
          className="of-apple-card-button"
        />
      </div>
    </article>
  );
}

export default function HomeProducts({
  products = [],
  savedProductIds = [],
}) {
  if (!products.length) return null;

  const savedIds = new Set(savedProductIds);

  const spotlight =
    products.find((product) => product.is_featured) || products[0];

  const remainingProducts = products.filter(
    (product) => product.id !== spotlight.id
  );

  return (
    <div className="of-apple-home">

      <section className="of-apple-intro">
        <span className="of-apple-eyebrow">THE ONIONFRYS COLLECTION</span>

        <h1>
          Good things.
          <br />
          Thoughtfully chosen.
        </h1>

        <p>
          Discover useful little upgrades and unexpected favourites
          for your everyday.
        </p>
      </section>

      <section className="of-apple-feature-section">
        <SpotlightProduct
          product={spotlight}
          initialSaved={savedIds.has(spotlight.id)}
        />
      </section>

      {remainingProducts.length > 0 && (
        <section className="of-apple-collection">
          <div className="of-apple-collection-heading">
            <div>
              <span className="of-apple-eyebrow">MORE TO EXPLORE</span>
              <h2>Find your next favourite.</h2>
            </div>

            <Link href="/products">
              View all products →
            </Link>
          </div>

          <div className="of-apple-product-grid">
            {remainingProducts.map((product) => (
              <CollectionCard
                key={product.id}
                product={product}
                initialSaved={savedIds.has(product.id)}
              />
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
