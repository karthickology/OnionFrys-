
import Link from "next/link";
import ProductCatalog from "@/components/product-catalog";
import { getCatalogue } from "@/lib/catalog";

const BASE_URL = "https://onionfrys.store";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Shop Unique Products",
  description:
    "Explore the OnionFrys collection. Discover useful things, unusual finds and products you didn't know you needed.",

  alternates: {
    canonical: "/products",
  },

  openGraph: {
    title: "Shop Unique Products | OnionFrys",
    description:
      "Discover useful things, unusual finds and interesting products at OnionFrys.",
    url: `${BASE_URL}/products`,
    siteName: "OnionFrys",
    type: "website",
  },

  twitter: {
    card: "summary",
    title: "Shop Unique Products | OnionFrys",
    description:
      "Discover useful things, unusual finds and interesting products at OnionFrys.",
  },

  robots: {
    index: true,
    follow: true,
  },
};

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
    <main className="catalog-page">
      <header className="catalog-topbar">
        <Link className="catalog-brand" href="/">
          onion<span>frys.</span>
        </Link>

        <nav>
          <Link href="/">Home</Link>
          <Link href="/products">Shop</Link>
          <Link href="/digital">Digital</Link>
          <Link className="catalog-compare-nav" href="/compare">
            Compare
          </Link>
          <Link href="/account">Account</Link>
          <Link href="/account/wishlist">Wishlist</Link>
        </nav>
      </header>

      <section className="catalog-intro">
        <div className="catalog-eyebrow">
          THE ONIONFRYS COLLECTION
        </div>

        <h1>
          Find your <em>next thing.</em>
        </h1>

        <p>
          Useful things, odd things, and a few things you didn't
          know you needed.
        </p>
      </section>

      <section className="catalog-content">
        {error ? (
          <div className="catalog-notice">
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

      <footer className="catalog-footer">
        <span>onionfrys. — Good things. Odd energy.</span>

        <nav>
          <Link href="/">Home</Link>
          <Link href="/digital">Digital Products</Link>
          <Link href="/account">Account</Link>
          <Link href="/account/wishlist">Wishlist</Link>
        </nav>
      </footer>
    </main>
  );
}
