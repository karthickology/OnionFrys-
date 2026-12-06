
import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import { AddToCartButton } from "@/components/cart-controls";
import WishlistButton from "@/components/wishlist-button";

function ProductCard({ product, initialSaved }) {
  return (
    <article className="of-product-card">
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

function SectionHeading({ title, subtitle }) {
  return (
    <div className="of-home-section-heading">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>

      <Link href="/products">
        Explore all products →
      </Link>
    </div>
  );
}

function ProductSection({
  title,
  subtitle,
  products,
  savedIds,
  layout,
}) {
  if (!products.length) return null;

  return (
    <section className="of-home-section">
      <SectionHeading
        title={title}
        subtitle={subtitle}
      />

      {layout === "featured" ? (
        <div className="of-featured-layout">
          <ProductCard
            product={products[0]}
            initialSaved={savedIds.has(products[0].id)}
          />

          {products.length > 1 && (
            <div className="of-featured-side">
              {products.slice(1).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  initialSaved={savedIds.has(product.id)}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className={layout}>
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              initialSaved={savedIds.has(product.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default function HomeProducts({
  products = [],
  savedProductIds = [],
}) {
  const savedIds = new Set(savedProductIds);

  const featured = products.slice(0, 3);
  const explore = products.slice(3, 7);
  const best = products.slice(7, 11);
  const newest = products.slice(11, 15);

  return (
    <div className="of-home-products">

      <ProductSection
        title="Featured Finds"
        subtitle="A few good things worth a closer look."
        products={featured}
        savedIds={savedIds}
        layout="featured"
      />

      <ProductSection
        title="Explore the Collection"
        subtitle="Useful little upgrades. Unexpected favourites."
        products={explore}
        savedIds={savedIds}
        layout="of-explore-grid"
      />

      <ProductSection
        title="Best of OnionFrys"
        subtitle="The pieces that make everyday life a little better."
        products={best}
        savedIds={savedIds}
        layout="of-best-grid"
      />

      <ProductSection
        title="New at OnionFrys"
        subtitle="More to discover from the collection."
        products={newest}
        savedIds={savedIds}
        layout="of-new-grid"
      />

    </div>
  );
}
