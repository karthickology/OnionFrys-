
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import "./order-details.css";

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
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function readableStatus(status) {
  return String(status || "processing")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getStatusClass(status) {
  const value = String(status || "").toLowerCase();

  if (["completed", "delivered", "paid"].includes(value)) {
    return "order-status-success";
  }

  if (["cancelled", "failed", "refunded"].includes(value)) {
    return "order-status-danger";
  }

  return "order-status-pending";
}

export default async function OrderDetailsPage({ params }) {
  const { id } = await params;

  const supabase = await createClient();

  if (!supabase) {
    redirect("/login");
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect(`/login?next=/account/orders/${id}`);
  }

  const { data: order, error } = await supabase
    .from("orders")
    .select(`
      id,
      order_number,
      customer_name,
      status,
      payment_status,
      payment_method,
      currency,
      subtotal,
      discount_total,
      shipping_total,
      total,
      coupon_code,
      shipping_address,
      created_at,
      order_items (
        id,
        product_name,
        sku,
        unit_price,
        quantity,
        line_total
      )
    `)
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Order details error:", error.message);
    throw new Error("Unable to load order details.");
  }

  if (!order) {
    notFound();
  }

  const address = order.shipping_address || {};
  const items = order.order_items || [];

  return (
    <main className="order-details-page">
      <header className="order-details-header">
        <Link href="/" className="order-details-brand">
          onion<span>frys.</span>
        </Link>

        <Link href="/account" className="order-back-link">
          ← My account
        </Link>
      </header>

      <div className="order-details-content">
        <div className="order-breadcrumb">
          <Link href="/account">My account</Link>
          <span>/</span>
          <span>Order details</span>
        </div>

        <section className="order-details-heading">
          <div>
            <div className="order-details-eyebrow">ORDER DETAILS</div>
            <h1>{order.order_number || "Your order"}</h1>
            <p>Placed on {formatDate(order.created_at)}</p>
          </div>

          <span
            className={`order-details-status ${getStatusClass(order.status)}`}
          >
            {readableStatus(order.status)}
          </span>
        </section>

        <div className="order-details-grid">
          <div className="order-details-main">
            <section className="order-details-card">
              <div className="order-details-card-heading">
                <div>
                  <h2>Items ordered</h2>
                  <p>{items.length} product line(s)</p>
                </div>
              </div>

              {items.length === 0 ? (
                <p className="order-details-empty">
                  No item details are available for this order.
                </p>
              ) : (
                <div className="order-details-items">
                  {items.map((item) => (
                    <article
                      className="order-details-item"
                      key={item.id}
                    >
                      <div className="order-item-placeholder">▧</div>

                      <div className="order-item-description">
                        <strong>{item.product_name || "Product"}</strong>
                        <span>SKU: {item.sku || "N/A"}</span>
                        <span>Quantity: {item.quantity}</span>
                        <span>
                          Unit price: {formatMoney(item.unit_price, order.currency)}
                        </span>
                      </div>

                      <strong className="order-item-price">
                        {formatMoney(item.line_total, order.currency)}
                      </strong>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="order-details-card">
              <h2>Shipping information</h2>

              <div className="order-shipping-address">
                <strong>
                  {address.full_name || order.customer_name || "Customer"}
                </strong>

                {address.address_line1 && (
                  <span>{address.address_line1}</span>
                )}

                {address.address_line2 && (
                  <span>{address.address_line2}</span>
                )}

                <span>
                  {[address.city, address.state, address.postal_code]
                    .filter(Boolean)
                    .join(", ")}
                </span>

                {address.country && <span>{address.country}</span>}

                {address.phone && (
                  <span>Phone: {address.phone}</span>
                )}
              </div>
            </section>
          </div>

          <aside className="order-details-sidebar">
            <section className="order-details-card">
              <h2>Payment information</h2>

              <div className="order-payment-row">
                <span>Payment status</span>
                <strong>{readableStatus(order.payment_status)}</strong>
              </div>

              <div className="order-payment-row">
                <span>Payment method</span>
                <strong>{readableStatus(order.payment_method)}</strong>
              </div>
            </section>

            <section className="order-details-card">
              <h2>Order summary</h2>

              <div className="order-summary-row">
                <span>Subtotal</span>
                <strong>
                  {formatMoney(order.subtotal, order.currency)}
                </strong>
              </div>

              <div className="order-summary-row">
                <span>Discount</span>
                <strong>
                  -{formatMoney(order.discount_total, order.currency)}
                </strong>
              </div>

              {order.coupon_code && (
                <div className="order-coupon-label">
                  Coupon applied: {order.coupon_code}
                </div>
              )}

              <div className="order-summary-row">
                <span>Shipping</span>
                <strong>
                  {formatMoney(order.shipping_total, order.currency)}
                </strong>
              </div>

              <div className="order-summary-total">
                <span>Order total</span>
                <strong>
                  {formatMoney(order.total, order.currency)}
                </strong>
              </div>
            </section>
          </aside>
        </div>

        <Link href="/account" className="order-details-return">
          ← Back to order history
        </Link>
      </div>

      <footer className="order-details-footer">
        onion<span>frys.</span> · Customer account
      </footer>
    </main>
  );
}
