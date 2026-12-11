
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCatalogue } from "@/lib/catalog";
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
        <div className="of-editorial-placeholder">OnionFrys.</div>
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

function ProductBadge({ product, featured = false }) {
  const badge = product.badge || (featured ? "Featured" : "");

  if (!badge) return null;

  return (
    <span className="of-dtc-badge">{badge}</span>
  );
}

function ProductInformation({ product, number }) {
  const rating = Number(product.rating);
  const reviewCount = Number(product.review_count);

  const hasRating =
    Number.isFinite(rating) &&
    rating > 0 &&
    rating <= 5;

  const category =
    product.category?.name ||
    (typeof product.category === "string"
      ? product.category
      : "ONIONFRYS PICK");

  return (
    <div className="of-dtc-information">
      <div className="of-dtc-topline">
        {number ? (
          <span className="of-dtc-number">{number}</span>
        ) : (
          <span className="of-dtc-category">{category}</span>
        )}
      </div>

      <h3 className="of-dtc-name">
        <Link href={`/products/${product.slug}`}>
          {product.name}
        </Link>
      </h3>

      {product.description ? (
        <p className="of-dtc-description">
          {product.description}
        </p>
      ) : null}

      {hasRating && (
        <div className="of-dtc-rating">
          <span aria-label={`${rating} out of 5 stars`}>
            {"★".repeat(Math.round(rating))}
            {"☆".repeat(5 - Math.round(rating))}
          </span>

          <strong>{rating.toFixed(1)}</strong>

          {reviewCount > 0 && (
            <small>({reviewCount} reviews)</small>
          )}
        </div>
      )}

      <div className="of-dtc-purchase">
        <strong className="of-dtc-price">
          {formatPrice(product.price, product.currency)}
        </strong>

        <AddToCartButton
          product={product}
          className="of-editorial-add of-dtc-add"
        />

        <Link
          href={`/products/${product.slug}`}
          className="of-dtc-details"
        >
          View product details →
        </Link>
      </div>
    </div>
  );
}

function ProductCard({ product, savedIds, number }) {
  return (
    <article className="of-dtc-card">
      <div className="of-dtc-image-wrap">
        <ProductImage product={product} />
        <WishlistControl product={product} savedIds={savedIds} />
        <ProductBadge product={product} />
      </div>

      <ProductInformation
        product={product}
        number={number}
      />
    </article>
  );
}

function FeaturedFind({ product, savedIds }) {
  if (!product) return null;

  return (
    <section className="of-editorial-featured">
      <div className="of-editorial-featured-image">
        <ProductImage product={product} />
        <WishlistControl product={product} savedIds={savedIds} />
        <ProductBadge product={product} featured />
      </div>

      <div className="of-editorial-featured-copy">
        <span className="of-editorial-kicker">FEATURED FINDS</span>

        <ProductInformation product={product} />
      </div>
    </section>
  );
}

function ExploreTile({ product, number, savedIds }) {
  return (
    <ProductCard
      product={product}
      savedIds={savedIds}
      number={number}
    />
  );
}

function BestProductCard({ product, savedIds }) {
  return (
    <ProductCard
      product={product}
      savedIds={savedIds}
    />
  );
}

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

function NewShowcase({ products, savedIds }) {
  if (!products.length) return null;

  return (
    <section className="of-editorial-new">
      <div className="of-editorial-section-heading">
        <div>
          <span className="of-editorial-kicker">
            JUST A LITTLE SOMETHING NEW
          </span>
          <h2>New at OnionFrys.</h2>
        </div>

        <Link href="/products">Explore all products →</Link>
      </div>

      <div className="of-dtc-grid">
        {products.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            savedIds={savedIds}
            number={`0${index + 1}`}
          />
        ))}
      </div>
    </section>
  );
}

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

export default async function HomeProducts({
  products = [],
  savedProductIds = [],
}) {
  if (!products.length) return null;

  const savedIds = new Set(savedProductIds);

  const defaultFeatured =
    products.find((product) => product.is_featured) || products[0];

  const remaining = products.filter(
    (product) => product.id !== defaultFeatured.id
  );

  const defaults = {
    featured_finds: [defaultFeatured],
    explore_collection: remaining.slice(0, 3),
    best_of_onionfrys: remaining.slice(0, 6),
    made_for_your_space: [
      remaining[3] || remaining[0] || defaultFeatured,
    ],
    new_at_onionfrys: remaining.slice(-2),
    details_matter: [
      remaining[4] ||
        remaining[remaining.length - 1] ||
        defaultFeatured,
    ],
  };

  const supabase = await createClient();
  let selectedRows = [];

  if (supabase) {
    const { data, error } = await supabase
      .from("homepage_section_products")
      .select("section_key,product_id,sort_order")
      .order("sort_order", { ascending: true });

    if (!error && data?.length) {
      selectedRows = data;
    }
  }

  let allProducts = products;

  if (selectedRows.length) {
    const selectedIds = [
      ...new Set(selectedRows.map((row) => row.product_id)),
    ];

    const existingIds = new Set(
      products.map((product) => product.id)
    );

    const missingIds = selectedIds.filter(
      (id) => !existingIds.has(id)
    );

    if (missingIds.length) {
      try {
        const catalogue = await getCatalogue({
          page: 1,
          pageSize: 100,
          sort: "featured",
        });

        allProducts = catalogue.products || products;
      } catch {
        allProducts = products;
      }
    }
  }

  const productById = new Map(
    allProducts.map((product) => [product.id, product])
  );

  const selections = { ...defaults };

  for (const sectionKey of Object.keys(defaults)) {
    const rows = selectedRows.filter(
      (row) => row.section_key === sectionKey
    );

    if (rows.length) {
      selections[sectionKey] = rows
        .map((row) => productById.get(row.product_id))
        .filter(Boolean);
    }
  }

  const featured = selections.featured_finds[0];
  const exploreProducts = selections.explore_collection;
  const bestProducts = selections.best_of_onionfrys;
  const spaceProduct = selections.made_for_your_space[0];
  const newProducts = selections.new_at_onionfrys;
  const detailsProduct = selections.details_matter[0];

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

          <div className="of-dtc-grid">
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
              <span className="of-editorial-kicker">
                THE ONIONFRYS EDIT
              </span>
              <h2>Best of OnionFrys.</h2>
            </div>

            <Link href="/products">Shop everything →</Link>
          </div>

          <div className="of-dtc-grid">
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
        products={newProducts}
        savedIds={savedIds}
      />

      <DetailsFeature product={detailsProduct} />
    </div>
  );
}
