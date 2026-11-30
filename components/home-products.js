
import Link from "next/link";

function ProductCard({ product, index = 0 }) {
  const price = Number(product.price);
  const comparePrice = Number(product.compare_at_price);

  const hasDiscount =
    product.compare_at_price != null &&
    Number.isFinite(comparePrice) &&
    comparePrice > price;

  return (
    <Link href={`/products/${product.slug}`} className="home-product-card">
      <div className="home-product-image">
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

        {hasDiscount && (
          <span className="home-product-badge">SPECIAL PRICE</span>
        )}

        {index === 0 && !hasDiscount && (
          <span className="home-product-badge">FEATURED</span>
        )}

        <span className="home-product-quick-view">View product ↗</span>
      </div>

      <div className="home-product-info">
        <h3>{product.name}</h3>
        <div className="home-product-prices">
          <strong>
            {product.currency || "USD"} {price.toFixed(2)}
          </strong>
          {hasDiscount && (
            <del>
              {product.currency || "USD"} {comparePrice.toFixed(2)}
            </del>
          )}
        </div>
      </div>
    </Link>
  );
}

function ProductGrid({ products = [] }) {
  return (
    <div className="home-product-grid">
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} index={index} />
      ))}
    </div>
  );
}

export default function HomeProducts({ products = [], categories = [] }) {
  const featured = products.filter((product) => product.is_featured);
  const pick = featured[0] || products[0];

  const justDropped = products.slice(0, 4);

  const crowdFavourites = (
    featured.length > 1
      ? featured.filter((product) => product.id !== pick?.id)
      : products.filter((product) => product.id !== pick?.id)
  ).slice(0, 4);

  const socialProducts = products.filter(
    (product) => product.image?.url
  ).slice(0, 4);

  return (
    <>
      {/* JUST DROPPED */}
      <section className="home-section home-drop-section">
        <div className="home-section-heading">
          <div>
            <span className="home-section-eyebrow">THE LATEST EDIT</span>
            <h2>Just dropped<span>.</span></h2>
          </div>
          <Link href="/products">Explore everything ↗</Link>
        </div>

        {justDropped.length > 0 ? (
          <ProductGrid products={justDropped} />
        ) : (
          <p>New products are coming soon.</p>
        )}
      </section>

      {/* THE ONIONFRYS PICK */}
      {pick && (
        <section className="home-pick-section">
          <div className="home-pick-image">
            {pick.image?.url ? (
              <img
                src={pick.image.url}
                alt={pick.image.alt || pick.name}
              />
            ) : (
              <div className="home-product-placeholder">
                <span className="home-product-placeholder-mark">
                  onion<span>frys.</span>
                </span>
              </div>
            )}
            <span className="home-pick-image-tag">THE ONIONFRYS PICK</span>
          </div>

          <div className="home-pick-content">
            <span className="home-section-eyebrow">ONE TO KNOW</span>
            <h2>
              The one
              <br />
              worth a look<span>.</span>
            </h2>
            <p>{pick.name}</p>
            <div className="home-pick-price">
              {pick.currency || "USD"} {Number(pick.price).toFixed(2)}
            </div>
            <Link href={`/products/${pick.slug}`} className="home-dark-button">
              Discover the pick <span>↗</span>
            </Link>
          </div>
        </section>
      )}

      {/* BRAND SIGNATURE */}
      <div className="home-brand-strip" aria-label="OnionFrys brand message">
        <span>GOOD THINGS.</span>
        <i>✳</i>
        <span>ODD ENERGY.</span>
        <i>✳</i>
        <span>FIND YOUR DIFFERENT.</span>
        <i>✳</i>
        <span>ONIONFRYS.</span>
      </div>

      {/* FIND YOUR VIBE */}
      {categories.length > 0 && (
        <section className="home-section home-vibe-section">
          <div className="home-section-heading">
            <div>
              <span className="home-section-eyebrow">EXPLORE YOUR STYLE</span>
              <h2>Find your vibe<span>.</span></h2>
            </div>
            <Link href="/products">All collections ↗</Link>
          </div>

          <div className="home-vibe-grid">
            {categories.map((category, index) => (
              <Link
                key={category.id}
                href={`/products?category=${encodeURIComponent(category.slug)}`}
                className={`home-vibe-card home-vibe-${index % 4}`}
              >
                <span className="home-vibe-number">
                  0{index + 1}
                </span>
                <span className="home-vibe-name">{category.name}</span>
                <span className="home-vibe-arrow">↗</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* CAMPAIGN BANNER */}
      <section className="home-campaign-banner">
        <div>
          <span>GOOD THINGS. ODD ENERGY.</span>
          <h2>Different looks good on you.</h2>
          <Link href="/products">Find your next favourite ↗</Link>
        </div>
          <div className="home-campaign-symbol">O.</div>
      </section>

      {/* CROWD FAVOURITES */}
      {crowdFavourites.length > 0 && (
        <section className="home-section home-favourites-section">
          <div className="home-section-heading">
            <div>
              <span className="home-section-eyebrow">WORTH A SECOND LOOK</span>
              <h2>The crowd favourites<span>.</span></h2>
            </div>
            <Link href="/products">Shop all products ↗</Link>
          </div>
          <ProductGrid products={crowdFavourites} />
        </section>
      )}

      {/* BRAND STORY */}
      <section className="home-story-section">
        <span className="home-section-eyebrow">A LITTLE ABOUT US</span>
        <h2>
          Not here to fit in.
          <br />
          Here to <em>stand out.</em>
        </h2>
        <p>
          Good things don't have to be ordinary. Discover something different
          with OnionFrys.
        </p>
        <Link href="/products">Explore OnionFrys ↗</Link>
      </section>

      {/* SOCIAL-STYLE PRODUCT WALL */}
      {socialProducts.length > 0 && (
        <section className="home-section home-social-section">
          <div className="home-section-heading">
            <div>
              <span className="home-section-eyebrow">A CLOSER LOOK</span>
              <h2>The OnionFrys universe<span>.</span></h2>
            </div>
            <Link href="/products">Explore the store ↗</Link>
          </div>

          <div className="home-social-grid">
            {socialProducts.map((product, index) => (
              <Link
                href={`/products/${product.slug}`}
                key={product.id}
                className={`home-social-tile home-social-tile-${index}`}
              >
                <img
                  src={product.image.url}
                  alt={product.image.alt || product.name}
                />
                <span>{product.name} ↗</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
