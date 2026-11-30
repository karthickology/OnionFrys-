
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "@/components/sign-out-button";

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

function formatDate(value) {
  if (!value) return "Date unavailable";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function statusClass(status) {
  const value = String(status || "").toLowerCase();

  if (["completed", "delivered", "paid"].includes(value)) {
    return "account-status success";
  }

  if (["cancelled", "failed", "refunded"].includes(value)) {
    return "account-status danger";
  }

  return "account-status pending";
}

export default async function AccountPage() {
  const supabase = await createClient();

  if (!supabase) redirect("/login");

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login?next=/account");
  }

  const [{ data: profile }, { data: orders, error: ordersError }] =
    await Promise.all([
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
    ]);

  if (ordersError) {
    console.error("Customer order history error:", ordersError.message);
  }

  const customerOrders = orders || [];

  return (
    <main className="auth-shell account-shell">
      <header className="account-top">
        <Link className="brand" href="/">
          onion<span>frys.</span>
        </Link>
        <SignOutButton />
      </header>

      <section className="auth-card account-card">
        <div className="eyebrow">Customer space</div>
        <h1>My account</h1>
        <p className="muted">
          Manage your account and keep track of your orders.
        </p>

        <div className="account-detail">
          <span>Email</span>
          <strong>{user.email}</strong>
        </div>

        <div className="account-detail">
          <span>Name</span>
          <strong>
            {profile?.full_name || user.user_metadata?.full_name || "Not added yet"}
          </strong>
        </div>

        <div className="account-orders-heading">
          <div>
            <div className="eyebrow">Your purchases</div>
            <h2>Order history</h2>
          </div>
          <span className="account-order-count">
            {customerOrders.length} orders
          </span>
        </div>

        {ordersError ? (
          <p className="account-empty">
            We couldn't load your orders right now. Please refresh the page.
          </p>
        ) : customerOrders.length === 0 ? (
          <div className="account-empty">
            <h3>No orders yet</h3>
            <p>Your purchases will appear here after you place an order.</p>
            <Link className="button secondary" href="/">
              Explore products
            </Link>
          </div>
        ) : (
          <div className="account-order-list">
            {customerOrders.map((order) => (
              <article className="account-order" key={order.id}>
                <div className="account-order-main">
                  <div>
                    <span className="account-order-label">Order number</span>
                    <strong>{order.order_number}</strong>
                  </div>

                  <span className={statusClass(order.status)}>
                    {order.status || "Processing"}
                  </span>
                </div>

                <div className="account-order-meta">
                  <span>{formatDate(order.created_at)}</span>
                  <span>
                    Payment: {order.payment_status || "Pending"}
                  </span>
                </div>

                <div className="account-order-bottom">
                  <strong>
                    {formatMoney(order.total, order.currency)}
                  </strong>
                  <span className="account-order-reference">
                    Order recorded
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}

        <Link className="button secondary account-home-link" href="/">
          Back to home
        </Link>
      </section>
    </main>
  );
}
