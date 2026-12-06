
import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import { AddToCartButton } from "@/components/cart-controls";
import WishlistButton from "@/components/wishlist-button";

function ProductImage({ product, className = "" }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className={`of-editorial-image ${className}`}
      aria-label={`View ${product.name}`}
    >
      {product.image?.url ? (
        <img
          src={product.image.url}
          alt={product.image.alt || product.name}
        />
      ) : (
        <div className="of-editorial-placeholder">
          OnionFrys.
        </div>
      )}
    </Link>
  );
}

function WishlistControl({ product, savedIds }) {
  return (
    <div className="of-editorial-wishlist">
      <WishlistButton
        productId={product.id}
        initialSaved={savedIds.has(product.id)}
      />
    </div>
  );
}

function ProductActions({ product }) {
  return (
    <div className="of-editorial-actions">
      <AddToCartButton
        product={product}
        className="of-editorial-add"
      />
      <Link
        href={`/products/${product.slug}`}
        className="of-editorial-learn"
      >
        View details →
      </Link>
    </div>
  );
}

/* 3. Featured Finds */

function FeaturedFind({ product, savedIds }) {
  if (!product) return null;

  return (
    <section className="of-editorial-featured">
      <div className="of-editorial-featured-image">
        <ProductImage product={product} />
        <WishlistControl product={product} savedIds={savedIds} />
      </div>

      <div className="of-editorial-featured-copy">
        <span className="of-editorial-kicker">FEATURED FINDS</span>
        <h2>{product.name}</h2>

        <p>
          {product.description ||
            "A thoughtful find for the things you do every day."}
        </p>

        <strong className="of-editorial-price">
          {formatPrice(product.price, product.currency)}
        </strong>

        <ProductActions product={product} />
      </div>
    </section>
  );
}

/* 4. Explore the Collection */

function ExploreTile({ product, number, savedIds }) {
  return (
    <article className="of-editorial-explore-tile">
      <div className="of-editorial-explore-image">
        <ProductImage product={product} />
        <WishlistControl product={product} savedIds={savedIds} />
      </div>

      <div className="of-editorial-tile-copy">
        <span>{number}</span>
        <div>
          <h3>
            <Link href={`/products/${product.slug}`}>
              {product.name}
            </Link>
          </h3>
          <p>{formatPrice(product.price, product.currency)}</p>
        </div>
        <Link
          href={`/products/${product.slug}`}
          className="of-editorial-arrow"
          aria-label={`Explore ${product.name}`}
        >
          ↗
        </Link>
      </div>
    </article>
  );
}

/* 5. Best of OnionFrys */

function BestProductCard({ product, savedIds }) {
  return (
    <article className="of-editorial-best-card">
      <div className="of-editorial-best-image">
        <ProductImage product={product} />
        <WishlistControl product={product} savedIds={savedIds} />
      </div>

      <div className="of-editorial-best-copy">
        <h3>
          <Link href={`/products/${product.slug}`}>
            {product.name}
          </Link>
        </h3>
        <p>{formatPrice(product.price, product.currency)}</p>
        <AddToCartButton
          product={product}
          className="of-editorial-add"
        />
      </div>
    </article>
  );
}

/* 6. Made for Your Space */

function SpaceFeature({ product }) {
  if (!product) return null;

  return (
    <section className="of-editorial-space">
      <ProductImage product={product} />

      <div className="of-editorial-space-overlay">
        <span className="of-editorial-kicker">MADE FOR YOUR SPACE</span>
        <h2>A little more you.</h2>
        <p>
          Thoughtful finds that make your everyday spaces feel better.
        </p>
        <Link href={`/products/${product.slug}`}>
          Discover the collection →
        </Link>
      </div>
    </section>
  );
}

/* 7. New at OnionFrys */

function NewShowcase({ products, savedIds }) {
  if (!products.length) return null;

  return (
    <section className="of-editorial-new">
      <div className="of-editorial-section-heading">
        <div>
          <span className="of-editorial-kicker">JUST A LITTLE SOMETHING NEW</span>
          <h2>New at OnionFrys.</h2>
        </div>

        <Link href="/products">Explore all products →</Link>
      </div>

      <div className="of-editorial-new-grid">
        {products.map((product, index) => (
          <article
            className={`of-editorial-new-card of-editorial-new-card-${index + 1}`}
            key={product.id}
          >
            <div className="of-editorial-new-image">
              <ProductImage product={product} />
              <WishlistControl product={product} savedIds={savedIds} />
            </div>

            <div className="of-editorial-new-copy">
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
                className="of-editorial-add"
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* 8. The Details Matter */

function DetailsFeature({ product }) {
  if (!product) return null;

  return (
    <section className="of-editorial-details">
      <div className="of-editorial-details-copy">
        <span className="of-editorial-kicker">THE DETAILS MATTER</span>
        <h2>Good design lives in the little things.</h2>
        <p>
          The small details make the difference. Take a closer look
          at something worth keeping around.
        </p>
        <Link href={`/products/${product.slug}`}>
          Take a closer look →
        </Link>
      </div>

      <div className="of-editorial-details-image">
        <ProductImage product={product} />
      </div>
    </section>
  );
}

export default function HomeProducts({
  products = [],
  savedProductIds = [],
}) {
  if (!products.length) return null;

  const savedIds = new Set(savedProductIds);

  const featured =
    products.find((product) => product.is_featured) || products[0];

  const remaining = products.filter(
    (product) => product.id !== featured.id
  );

  const exploreProducts = remaining.slice(0, 3);
  const bestProducts = remaining.slice(0, 6);

  const spaceProduct =
    remaining[3] || remaining[0] || featured;

  const newProducts = remaining.slice(-2);

  const detailsProduct =
    remaining[4] ||
    remaining[remaining.length - 1] ||
    featured;

  return (
    <div className="of-editorial-home">

      <FeaturedFind
        product={featured}
        savedIds={savedIds}
      />

      {exploreProducts.length > 0 && (
        <section className="of-editorial-explore">
          <div className="of-editorial-section-heading">
            <div>
              <span className="of-editorial-kicker">EXPLORE</span>
              <h2>Find something unexpected.</h2>
            </div>

            <Link href="/products">View all products →</Link>
          </div>

          <div className="of-editorial-explore-grid">
            {exploreProducts.map((product, index) => (
              <ExploreTile
                key={product.id}
                product={product}
                number={`0${index + 1}`}
                savedIds={savedIds}
              />
            ))}
          </div>
        </section>
      )}

      {bestProducts.length > 0 && (
        <section className="of-editorial-best">
          <div className="of-editorial-section-heading">
            <div>
              <span className="of-editorial-kicker">THE ONIONFRYS EDIT</span>
              <h2>Best of OnionFrys.</h2>
            </div>

            <Link href="/products">Shop everything →</Link>
          </div>

          <div className="of-editorial-best-row">
            {bestProducts.map((product) => (
              <BestProductCard
                key={product.id}
                product={product}
                savedIds={savedIds}
              />
            ))}
          </div>
        </section>
      )}

      <SpaceFeature product={spaceProduct} />

      <NewShowcase
        products={newProducts.length ? newProducts : [featured]}
        savedIds={savedIds}
      />

      <DetailsFeature product={detailsProduct} />

    </div>
  );
}
