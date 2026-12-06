
import Link from "next/link";
import ProductCatalog from "@/components/product-catalog";
import { getCatalogue } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function ProductsPage({ searchParams }) {
  const params = await searchParams;
  const selectedCategory = params?.category || "";

  let catalogue = {
    products: [],
    categories: [],
    total: 0,
    hasMore: false,
  };

  let error = null;

  try {
    catalogue = await getCatalogue({
      page: 1,
      pageSize: 24,
      category: selectedCategory,
      sort: "featured",
    });
  } catch (err) {
    error = err.message || "Unable to load the catalogue.";
  }

  return (
    <main className="catalog-page of-catalog-page">
      <header className="catalog-topbar of-catalog-header">
        <Link className="catalog-brand" href="/" aria-label="OnionFrys home">
          onion<span>frys.</span>
        </Link>

        <nav aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link className="of-catalog-active-link" href="/products">
            Shop
          </Link>
          <Link className="catalog-compare-nav" href="/compare">
            Compare
          </Link>
          <Link href="/account">My account</Link>
        </nav>
      </header>

      <section className="catalog-intro of-catalog-intro">
        <div className="of-catalog-intro-copy">
          <span className="of-catalog-kicker">
            THE ONIONFRYS COLLECTION
          </span>

          <h1>
            Find your
            <br />
            <em>next thing.</em>
          </h1>

          <p>
            Useful things, odd things, and a few things you didn't
            know you needed.
          </p>

          <div className="of-catalog-intro-note">
            <span className="of-catalog-note-dot" />
            A considered collection of everyday finds.
          </div>
        </div>

        <div className="of-catalog-intro-art" aria-hidden="true">
          <span className="of-catalog-art-orbit of-catalog-art-orbit-one" />
          <span className="of-catalog-art-orbit of-catalog-art-orbit-two" />
          <span className="of-catalog-art-center">of.</span>
          <span className="of-catalog-art-caption">
            GOOD THINGS
            <br />
            ODD ENERGY.
          </span>
          <span className="of-catalog-art-index">01 / THE EDIT</span>
        </div>
      </section>

      <section className="catalog-content of-catalog-content">
        <div className="of-catalog-section-heading">
          <div>
            <span className="of-catalog-kicker">THE COLLECTION</span>
            <h2>Objects worth discovering.</h2>
          </div>
          <span className="of-catalog-heading-side">
            A little different. A little useful.
          </span>
        </div>

        {error ? (
          <div className="catalog-notice" role="alert">
            <strong>Catalogue temporarily unavailable.</strong>
            <p>{error}</p>
          </div>
        ) : (
          <ProductCatalog
            products={catalogue.products}
            categories={catalogue.categories}
            initialCategory={selectedCategory}
            initialTotal={catalogue.total}
            initialHasMore={catalogue.hasMore}
          />
        )}
      </section>

      <footer className="catalog-footer of-catalog-footer">
        <div>
          <Link className="of-catalog-footer-brand" href="/">
            onion<span>frys.</span>
          </Link>
          <p>Good things. Odd energy.</p>
        </div>

        <div className="of-catalog-footer-bottom">
          <span>Find your next thing.</span>
          <Link href="/">Back home ↗</Link>
        </div>
      </footer>
    </main>
  );
}
