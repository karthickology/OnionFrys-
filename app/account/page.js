
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLoyaltySummary } from "@/lib/loyalty";
import SignOutButton from "@/components/sign-out-button";
import { CartLink } from "@/components/cart-controls";
import "./account.css";

export const dynamic = "force-dynamic";

function formatMoney(amount, currency = "USD") {
  const value = Number(amount || 0);
  const safeCurrency = currency || "USD";

  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: safeCurrency,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${safeCurrency}`;
  }
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function readableStatus(status) {
  return String(status || "processing")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function statusClass(status) {
  const value = String(status || "").toLowerCase();

  if (["completed", "delivered", "paid"].includes(value)) {
    return "account-status account-status-success";
  }

  if (["cancelled", "failed", "refunded"].includes(value)) {
    return "account-status account-status-danger";
  }

  return "account-status account-status-pending";
}

export default async function AccountPage() {
  const supabase = await createClient();

  if (!supabase) {
    redirect("/login");
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login?next=/account");
  }

  const [profileResult, ordersResult, loyalty] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle(),

    supabase
      .from("orders")
      .select(`
        id,
        order_number,
        status,
        payment_status,
        currency,
        total,
        created_at
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50),

    getLoyaltySummary(supabase, user.id),
  ]);

  const profile = profileResult.data;
  const customerOrders = ordersResult.data || [];

  if (ordersResult.error) {
    console.error(
      "Customer order history error:",
      ordersResult.error.message
    );
  }

  const displayName = String(
    profile?.full_name ||
    user.user_metadata?.full_name ||
    "Customer"
  );

  return (
    <main className="customer-dashboard">
      <header className="customer-header">
        <Link href="/" className="customer-brand">
          onion<span>frys.</span>
        </Link>

        <nav className="customer-header-actions">
          <Link href="/" className="customer-store-link">
            Home
          </Link>
          <Link href="/products" className="customer-store-link">
            Shop
          </Link>
          <Link href="/digital" className="customer-store-link">
            Digital
          </Link>
          <Link href="/account/wishlist" className="customer-store-link">
            Wishlist
          </Link>
          <CartLink />
          <SignOutButton />
        </nav>
      </header>

      <div className="customer-content">
        <section className="customer-welcome">
          <div>
            <div className="customer-eyebrow">CUSTOMER ACCOUNT</div>
            <h1>Welcome back, {displayName}</h1>
            <p>Manage your account and keep track of your purchases.</p>
          </div>

          <div className="customer-avatar">
            {displayName.charAt(0).toUpperCase()}
          </div>
        </section>

        <section className="customer-overview">
          <article className="customer-overview-card">
            <div className="customer-overview-icon">▤</div>
            <div>
              <span>Total orders</span>
              <strong>{customerOrders.length}</strong>
            </div>
          </article>

          <article className="customer-overview-card">
            <div className="customer-overview-icon">✓</div>
            <div>
              <span>Account status</span>
              <strong className="customer-active-label">Active</strong>
            </div>
          </article>
        </section>

        <section className="customer-panel loyalty-panel">
          <div className="customer-panel-heading">
            <div>
              <div className="customer-eyebrow">REWARDS PROGRAM</div>
              <h2>Loyalty & Rewards</h2>
              <p>Earn points when you shop with OnionFrys.</p>
            </div>

            <span className="customer-count">Customer rewards</span>
          </div>

          <div className="loyalty-balance-card">
            <div>
              <span>AVAILABLE POINTS</span>
              <strong>{loyalty.balance.toLocaleString("en")}</strong>
              <p>Your current rewards balance</p>
            </div>
            <div className="loyalty-balance-icon">★</div>
          </div>

          <div className="loyalty-stats">
            <article>
              <span>Total earned</span>
              <strong>{loyalty.earned.toLocaleString("en")}</strong>
            </article>

            <article>
              <span>Total redeemed</span>
              <strong>{loyalty.redeemed.toLocaleString("en")}</strong>
            </article>
          </div>

          <div className="loyalty-history">
            <h3>Recent points activity</h3>

            {loyalty.transactions.length === 0 ? (
              <div className="customer-empty">
                <h3>No rewards activity yet</h3>
                <p>
                  Complete a successful order to start earning points.
                </p>
              </div>
            ) : (
              <div className="loyalty-transaction-list">
                {loyalty.transactions.map((transaction) => (
                  <article
                    className="loyalty-transaction"
                    key={transaction.id}
                  >
                    <div>
                      <strong>
                        {transaction.description ||
                          readableStatus(transaction.transaction_type)}
                      </strong>
                      <span>{formatDate(transaction.created_at)}</span>
                    </div>

                    <strong
                      className={
                        transaction.points > 0
                          ? "loyalty-points-positive"
                          : "loyalty-points-negative"
                      }
                    >
                      {transaction.points > 0 ? "+" : ""}
                      {transaction.points} pts
                    </strong>
                  </article>
                ))}
              </div>
            )}
          </div>

          <p className="loyalty-program-note">
            Earn 1 point for every whole currency unit spent on a successful
            order. Redemption will be available in the next step.
          </p>
        </section>

        <div className="customer-main-grid">
          <section className="customer-panel customer-orders-panel">
            <div className="customer-panel-heading">
              <div>
                <div className="customer-eyebrow">PURCHASES</div>
                <h2>Order history</h2>
                <p>Your recent orders and their current status.</p>
              </div>

              <span className="customer-count">
                {customerOrders.length} orders
              </span>
            </div>

            {ordersResult.error ? (
              <div className="customer-empty">
                <h3>Unable to load orders</h3>
                <p>Please refresh the page to try again.</p>
              </div>
            ) : customerOrders.length === 0 ? (
              <div className="customer-empty">
                <div className="customer-empty-icon">🛍</div>
                <h3>No orders yet</h3>
                <p>
                  When you place your first order, it will appear here.
                </p>
                <Link href="/" className="customer-primary-button">
                  Explore products
                </Link>
              </div>
            ) : (
              <div className="customer-order-list">
                {customerOrders.map((order) => (
                  <article
                    className="customer-order-card"
                    key={order.id}
                  >
                    <div className="customer-order-top">
                      <div>
                        <span className="customer-order-caption">
                          ORDER NUMBER
                        </span>

                        <Link
                          href={`/account/orders/${order.id}`}
                          className="customer-order-number"
                        >
                          {order.order_number || "Order"} →
                        </Link>
                      </div>

                      <span className={statusClass(order.status)}>
                        {readableStatus(order.status)}
                      </span>
                    </div>

                    <div className="customer-order-bottom">
                      <div className="customer-order-info">
                        <span>Order date</span>
                        <strong>{formatDate(order.created_at)}</strong>
                      </div>

                      <div className="customer-order-info">
                        <span>Payment</span>
                        <strong>
                          {readableStatus(order.payment_status)}
                        </strong>
                      </div>

                      <div className="customer-order-total">
                        <span>Order total</span>
                        <strong>
                          {formatMoney(order.total, order.currency)}
                        </strong>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <aside className="customer-panel customer-profile-panel">
            <div className="customer-eyebrow">YOUR DETAILS</div>
            <h2>Account information</h2>
            <p className="customer-profile-description">
              Your registered customer details.
            </p>

            <div className="customer-profile-field">
              <span>Full name</span>
              <strong>{displayName}</strong>
            </div>

            <div className="customer-profile-field">
              <span>Email address</span>
              <strong className="customer-email">
                {user.email || "Not available"}
              </strong>
            </div>

            <div className="customer-profile-security">
              <span className="customer-security-icon">✓</span>
              <div>
                <strong>Signed in securely</strong>
                <p>
                  Your account is protected by Supabase authentication.
                </p>
              </div>
            </div>

            <Link
              href="/account/wishlist"
              className="customer-secondary-button"
            >
              ♡ My Wishlist
            </Link>

            <Link href="/" className="customer-secondary-button">
              Back to storefront
            </Link>
          </aside>
        </div>
      </div>

      <footer className="customer-footer">
        <span>onion<span>frys.</span></span>

        <nav className="customer-footer-nav">
          <Link href="/">Home</Link>
          <Link href="/products">Shop</Link>
          <Link href="/digital">Digital Products</Link>
          <Link href="/account/wishlist">Wishlist</Link>
          <Link href="/cart">Cart</Link>
        </nav>

        <span>Customer account</span>
      </footer>
    </main>
  );
}
