
import Link from "next/link";

function ProductCard({ product }) {
  const price = Number(product.price);
  const comparePrice = Number(product.compare_at_price);

  const hasDiscount =
    product.compare_at_price != null &&
    Number.isFinite(comparePrice) &&
    comparePrice > price;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="home-product-card"
    >
      <div className="home-product-image">
        {product.image?.url ? (
          <img
            src={product.image.url}
            alt={product.image.alt || product.name}
          />
        ) : (
          <span>onionfrys.</span>
        )}

        {hasDiscount && (
          <span className="home-product-badge">
            Special price
          </span>
        )}
      </div>

      <div className="home-product-info">
        <h3>{product.name}</h3>

        <div className="home-product-prices">
          <strong>
            {product.currency || "AED"} {price.toFixed(2)}
          </strong>

          {hasDiscount && (
            <del>
              {product.currency || "AED"} {comparePrice.toFixed(2)}
            </del>
          )}
        </div>

        <span className="home-product-link">
          View product →
        </span>
      </div>
    </Link>
  );
}

export default function HomeProducts({
  products = [],
  categories = [],
}) {
  const displayedProducts = products.slice(0, 6);

  return (
    <>
      {categories.length > 0 && (
        <section className="home-section">
          <div className="home-section-heading">
            <div>
              <span className="home-section-eyebrow">
                EXPLORE
              </span>
              <h2>Shop by category.</h2>
            </div>

            <Link href="/products">
              All products →
            </Link>
          </div>

          <div className="home-category-list">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/products?category=${encodeURIComponent(category.slug)}`}
                className="home-category-link"
              >
                {category.name}
                <span>↗</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="home-section">
        <div className="home-section-heading">
          <div>
            <span className="home-section-eyebrow">
              HANDPICKED FOR YOU
            </span>
            <h2>Just dropped.</h2>
          </div>

          <Link href="/products">
            View all products →
          </Link>
        </div>

        {displayedProducts.length > 0 ? (
          <div className="home-product-grid">
            {displayedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
              />
            ))}
          </div>
        ) : (
          <p>New products are coming soon.</p>
        )}
      </section>

      <section className="home-more">
        <span>GOOD THINGS. ODD ENERGY.</span>
        <h2>Your next favourite might be here.</h2>
        <Link href="/products">
          Explore all products →
        </Link>
      </section>
    </>
  );
}
