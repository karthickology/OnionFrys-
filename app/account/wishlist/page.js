
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCatalogue } from "@/lib/catalog";
import { CartLink } from "@/components/cart-controls";
import WishlistButton from "@/components/wishlist-button";
import SignOutButton from "@/components/sign-out-button";
import "./wishlist.css";

export const dynamic = "force-dynamic";

function formatMoney(amount, currency = "USD") {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: currency || "USD",
    }).format(Number(amount || 0));
  } catch {
    return `${Number(amount || 0).toFixed(2)} ${currency || "USD"}`;
  }
}

export default async function WishlistPage() {
  const supabase = await createClient();

  if (!supabase) redirect("/login");

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login?next=/account/wishlist");
  }

  const [
    { data: wishlistRows, error: wishlistError },
    { products },
  ] = await Promise.all([
    supabase
      .from("wishlist_items")
      .select("id,product_id,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),

    getCatalogue(),
  ]);

  if (wishlistError) {
    console.error("Wishlist error:", wishlistError.message);
  }

  const productById = new Map(
    products.map((product) => [product.id, product])
  );

  const wishlistProducts = (wishlistRows || [])
    .map((item) => productById.get(item.product_id))
    .filter(Boolean);

  return (
    <main className="wishlist-page">
      <header className="wishlist-header">
        <Link href="/" className="wishlist-brand">
          onion<span>frys.</span>
        </Link>

        <nav className="wishlist-header-actions">
          <Link href="/">Home</Link>
          <Link href="/products">Shop</Link>
          <Link href="/digital">Digital</Link>
          <Link href="/compare">Compare</Link>
          <Link href="/account">Account</Link>
          <CartLink />
          <SignOutButton />
        </nav>
      </header>

      <section className="wishlist-content">
        <div className="wishlist-heading">
          <div>
            <div className="wishlist-eyebrow">YOUR COLLECTION</div>
            <h1>My Wishlist</h1>
            <p>Products you've saved for later.</p>
          </div>

          <span className="wishlist-count">
            {wishlistProducts.length} saved
          </span>
        </div>

        {wishlistError ? (
          <div className="wishlist-empty">
            <h2>Unable to load your wishlist</h2>
            <p>Please refresh the page and try again.</p>
          </div>
        ) : wishlistProducts.length === 0 ? (
          <div className="wishlist-empty">
            <div className="wishlist-empty-icon">♡</div>
            <h2>Your wishlist is empty</h2>
            <p>Save products you like and find them here later.</p>
            <Link href="/products" className="wishlist-shop-button">
              Explore products
            </Link>
          </div>
        ) : (
          <div className="wishlist-grid">
            {wishlistProducts.map((product) => (
              <article className="wishlist-product" key={product.id}>
                <Link
                  href={`/products/${product.slug}`}
                  className="wishlist-product-image"
                >
                  {product.image?.url ? (
                    <img
                      src={product.image.url}
                      alt={product.image.alt || product.name}
                    />
                  ) : (
                    <div className="wishlist-no-image">
                      No image available
                    </div>
                  )}
                </Link>

                <div className="wishlist-product-info">
                  <Link
                    href={`/products/${product.slug}`}
                    className="wishlist-product-name"
                  >
                    {product.name}
                  </Link>

                  <strong className="wishlist-product-price">
                    {formatMoney(product.price, product.currency)}
                  </strong>

                  <div className="wishlist-product-actions">
                    <Link
                      href={`/products/${product.slug}`}
                      className="wishlist-view-button"
                    >
                      View product
                    </Link>

                    <WishlistButton
                      productId={product.id}
                      initialSaved={true}
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <Link href="/account" className="wishlist-back-link">
          ← Back to my account
        </Link>
      </section>

      <footer className="wishlist-footer">
        <p>© {new Date().getFullYear()} OnionFrys</p>
        <nav>
          <Link href="/">Home</Link>
          <Link href="/products">Shop</Link>
          <Link href="/digital">Digital Products</Link>
          <Link href="/account">Account</Link>
          <Link href="/cart">Cart</Link>
        </nav>
      </footer>
    </main>
  );
}

