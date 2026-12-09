
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCatalogue } from "@/lib/catalog";
import HomePromotions from "@/components/home-promotions";
import HomeProducts from "@/components/home-products";
import SiteFooter from "@/components/site-footer";
import { CartLink } from "@/components/cart-controls";
import "./homepage.css";
import "./homepage-reference.css";

const BASE_URL = "https://onionfrys.store";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Discover Something Different",
  description:
    "Discover unique products, useful finds and creative digital resources at OnionFrys. Find your next thing.",

  alternates: {
    canonical: "/",
  },

  openGraph: {
    title: "OnionFrys | Discover Something Different",
    description:
      "Explore unique products, useful finds and digital resources at OnionFrys.",
    url: BASE_URL,
    siteName: "OnionFrys",
    type: "website",
  },

  twitter: {
    card: "summary",
    title: "OnionFrys | Discover Something Different",
    description:
      "Explore unique products, useful finds and digital resources at OnionFrys.",
  },

  robots: {
    index: true,
    follow: true,
  },
};

function OnionLogo() {
  return (
    <Link href="/" className="reference-logo" aria-label="OnionFrys home">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path d="M20 5 C15 13 9 17 9 25 C9 32 14 36 20 36 C26 36 31 32 31 25 C31 17 25 13 20 5Z" />
        <path d="M20 6 C18 1 18 1 18 1 M20 7 C23 2 25 2 25 2 M20 7 C14 3 12 4 12 4" />
        <path d="M20 12 C16 18 14 21 14 26 C14 30 16 33 20 34 C24 33 26 30 26 26 C26 21 24 18 20 12Z" />
      </svg>
      <span>
        Onion<span>Frys</span>
      </span>
    </Link>
  );
}

export default async function HomePage() {
  const supabase = await createClient();

  let user = null;
  let promotions = [];
  let savedProductIds = [];

  if (supabase) {
    const { data } = await supabase.auth.getUser();
    user = data?.user ?? null;

    const now = new Date().toISOString();

    const { data: promotionData, error } = await supabase
      .from("promotions")
      .select("id, title, image_path, destination_url, button_label")
      .eq("status", "published")
      .or(`starts_at.is.null,starts_at.lte.${now}`)
      .or(`ends_at.is.null,ends_at.gt.${now}`)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (!error && promotionData) {
      promotions = promotionData.map((promotion) => ({
        ...promotion,
        image_url: supabase.storage
          .from("promotion-images")
          .getPublicUrl(promotion.image_path).data.publicUrl,
      }));
    }

    if (user) {
      const { data: savedItems } = await supabase
        .from("wishlist_items")
        .select("product_id")
        .eq("user_id", user.id);

      savedProductIds = (savedItems || []).map(
        (item) => item.product_id
      );
    }
  }

  const { products = [], categories = [] } = await getCatalogue({
    page: 1,
    pageSize: 16,
    sort: "featured",
  });

  return (
    <main className="site-shell home-storefront reference-storefront">
      <header className="reference-header">
        <OnionLogo />

        <nav className="reference-desktop-nav" aria-label="Main navigation">
          <Link className="reference-active" href="/">
            Home
          </Link>

          <Link href="/products">Products</Link>

          <Link href="/digital">Digital</Link>

          <details className="reference-category-menu">
            <summary>
              Categories <span>⌄</span>
            </summary>

            <div className="reference-category-dropdown">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/products?category=${encodeURIComponent(category.slug)}`}
                >
                  {category.name}
                </Link>
              ))}

              <Link href="/products">All products</Link>
            </div>
          </details>

          <Link href="/#about">About</Link>

          <Link href="/account/wishlist">
            Wishlist <span>♡</span>
          </Link>
        </nav>

        <form className="reference-search" action="/products">
          <input
            type="search"
            name="search"
            placeholder="Search products..."
            aria-label="Search products"
          />
          <button type="submit" aria-label="Search">
            ⌕
          </button>
        </form>

        <Link
          className="reference-account-icon"
          href={user ? "/account" : "/login"}
          aria-label={user ? "My account" : "Sign in"}
        >
          ♙
        </Link>

        <CartLink className="reference-cart-link" />

        <details className="reference-mobile-menu">
          <summary aria-label="Open navigation">☰</summary>

          <div className="reference-mobile-dropdown">
            <Link href="/">Home</Link>
            <Link href="/products">Products</Link>
            <Link href="/digital">Digital Products</Link>

            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/products?category=${encodeURIComponent(category.slug)}`}
              >
                {category.name}
              </Link>
            ))}

            <Link href="/account/wishlist">Wishlist</Link>

            <Link href={user ? "/account" : "/login"}>
              {user ? "My account" : "Sign in"}
            </Link>
          </div>
        </details>
      </header>

      <div className="home-container reference-home-container">
        <HomePromotions promotions={promotions} />

        <HomeProducts
          products={products}
          savedProductIds={savedProductIds}
        />

        <section
          className="reference-benefits"
          aria-label="Shopping benefits"
        >
          <div>
            <span className="reference-benefit-icon">🚚</span>
            <p>
              <strong>Fast Delivery</strong>
              <br />
              Across UAE
            </p>
          </div>

          <div>
            <span className="reference-benefit-icon">🛡️</span>
            <p>
              <strong>Secure Checkout</strong>
              <br />
              Simulated checkout
            </p>
          </div>

          <div>
            <span className="reference-benefit-icon">🎧</span>
            <p>
              <strong>Friendly Support</strong>
              <br />
              Always Here
            </p>
          </div>

          <div>
            <span className="reference-benefit-icon">🌿</span>
            <p>
              <strong>Shop Sustainable</strong>
              <br />
              Live Better
            </p>
          </div>
        </section>

        <div id="about">
          <SiteFooter />
        </div>
      </div>
    </main>
  );
}
