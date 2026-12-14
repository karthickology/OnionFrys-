
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { readCart, writeCart } from "@/lib/cart-storage";
import {
  createOrder,
  createDigitalOrder,
} from "@/app/checkout/actions";
import {
  trackEcommerce,
  formatEcommerceItem,
} from "@/lib/data-layer";

function formatMoney(amount, currency = "USD") {
  const code = String(currency || "USD").toUpperCase();

  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: code,
    }).format(Number(amount || 0));
  } catch {
    return `${Number(amount || 0).toFixed(2)} ${code}`;
  }
}

function getFirstExperimentAssignment(items) {
  return (
    items.find((item) => item?.experimentAssignment)
      ?.experimentAssignment || null
  );
}

function getTrackedItems(items) {
  return items.map((item) =>
    formatEcommerceItem(
      {
        ...item,
        productId: item.digitalProductId || item.productId,
        experimentAssignment: item.experimentAssignment || null,
      },
      item.quantity
    )
  );
}

export default function CheckoutForm({ customerEmail, customerName }) {
  const router = useRouter();
  const checkoutTracked = useRef(false);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [couponCode, setCouponCode] = useState("");

  const [address, setAddress] = useState({
    full_name: customerName || "",
    phone: "",
    address_line: "",
    city: "",
    country: "",
    postal_code: "",
  });

  useEffect(() => {
    setItems(readCart());
  }, []);

  const isDigitalOnly =
    items.length > 0 &&
    items.every((item) => Boolean(item.digitalProductId));

  const isMixedCart =
    items.some((item) => Boolean(item.digitalProductId)) &&
    items.some((item) => !item.digitalProductId);

  useEffect(() => {
    if (items.length === 0 || checkoutTracked.current) return;

    checkoutTracked.current = true;

    trackEcommerce("begin_checkout", {
      currency: String(items[0]?.currency || "USD").toUpperCase(),
      items: getTrackedItems(items),
      experimentAssignment: getFirstExperimentAssignment(items),
    });
  }, [items]);

  const currencyTotals = useMemo(() => {
    return items.reduce((totals, item) => {
      const currency = String(item.currency || "USD").toUpperCase();

      const lineTotal =
        Number(item.price || 0) * Number(item.quantity || 0);

      totals[currency] = (totals[currency] || 0) + lineTotal;

      return totals;
    }, {});
  }, [items]);

  function updateAddress(event) {
    const { name, value } = event.target;

    setAddress((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading || items.length === 0 || isMixedCart) return;

    setLoading(true);
    setMessage("");

    try {
      const result = isDigitalOnly
        ? await createDigitalOrder({
            items: items.map((item) => ({
              digitalProductId: item.digitalProductId,
              quantity: item.quantity,
            })),
            couponCode,
          })
        : await createOrder({
            items: items.map((item) => ({
              variantId: item.variantId,
              quantity: item.quantity,
            })),
            shippingAddress: address,
            couponCode,
          });

      if (result.redirectTo) {
        router.push(result.redirectTo);
        return;
      }

      if (!result.success) {
        setMessage(
          result.message ||
            "Unable to place your order. Please try again."
        );
        return;
      }

      trackEcommerce("purchase", {
        currency: String(result.currency || "USD").toUpperCase(),
        value: Number(result.total || 0),
        transaction_id: result.orderNumber,
        items: getTrackedItems(items),
        experimentAssignment: getFirstExperimentAssignment(items),
      });

      writeCart([]);
      setItems([]);
      setOrderNumber(result.orderNumber || "");
      setMessage("Your order has been placed successfully.");
    } catch (error) {
      console.error("Checkout error:", error);
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (orderNumber) {
    return (
      <section className="checkout-success">
        <div className="checkout-success-icon">✓</div>
        <div className="checkout-eyebrow">Order confirmed</div>
        <h1>Thank you for your order.</h1>
        <p>{message}</p>

        <div className="checkout-order-number">
          <span>Order number</span>
          <strong>{orderNumber}</strong>
        </div>

        <p className="checkout-muted">
          You can review your order details from your customer account.
        </p>

        <Link className="checkout-button" href="/account">
          Go to my account
        </Link>

        <Link className="checkout-continue-link" href="/">
          Continue shopping
        </Link>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="checkout-empty">
        <div className="checkout-empty-icon">🛍</div>
        <h1>Your cart is empty</h1>
        <p className="checkout-muted">
          Add products to your cart before proceeding to checkout.
        </p>

        <Link className="checkout-button" href="/">
          Explore products
        </Link>
      </section>
    );
  }

  if (isMixedCart) {
    return (
      <section className="checkout-empty">
        <div className="checkout-empty-icon">🛍</div>
        <h1>Separate your cart first</h1>
        <p className="checkout-muted">
          Physical and digital products must be checked out separately.
          Remove one product type from your cart to continue.
        </p>

        <Link className="checkout-button" href="/cart">
          Return to cart
        </Link>
      </section>
    );
  }

  return (
    <section className="checkout-page">
      <header className="checkout-header">
        <Link href="/" className="checkout-brand">
          OnionFrys
        </Link>

        <div className="checkout-header-label">
          <span className="checkout-header-dot" />
          Customer checkout
        </div>
      </header>

      <div className="checkout-intro">
        <div className="checkout-eyebrow">Almost there</div>
        <h1>Complete your order</h1>

        <p>
          {isDigitalOnly
            ? "Review your digital products and complete your order."
            : "Confirm your shipping details and review your order."}
        </p>
      </div>

      <div className="checkout-layout">
        <div className="checkout-card checkout-form-card">
          {isDigitalOnly ? (
            <div className="checkout-section-heading">
              <span className="checkout-section-number">01</span>
              <div>
                <h2>Digital order</h2>
                <p>No shipping address is required.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="checkout-section-heading">
                <span className="checkout-section-number">01</span>
                <div>
                  <h2>Shipping information</h2>
                  <p>Where should we send your order?</p>
                </div>
              </div>

              <div className="checkout-account">
                <span className="checkout-account-icon">✓</span>
                <div>
                  <strong>Signed in</strong>
                  <span>{customerEmail}</span>
                </div>
              </div>
            </>
          )}

          {isDigitalOnly && (
            <div className="checkout-account">
              <span className="checkout-account-icon">✓</span>
              <div>
                <strong>Signed in</strong>
                <span>{customerEmail}</span>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {!isDigitalOnly && (
              <div className="checkout-fields">
                <label className="checkout-field checkout-field-full">
                  Full name
                  <input
                    name="full_name"
                    value={address.full_name}
                    onChange={updateAddress}
                    maxLength={100}
                    autoComplete="name"
                    required
                  />
                </label>

                <label className="checkout-field checkout-field-full">
                  Phone number
                  <input
                    name="phone"
                    type="tel"
                    value={address.phone}
                    onChange={updateAddress}
                    maxLength={30}
                    autoComplete="tel"
                    required
                  />
                </label>

                <label className="checkout-field checkout-field-full">
                  Street address
                  <input
                    name="address_line"
                    value={address.address_line}
                    onChange={updateAddress}
                    maxLength={250}
                    autoComplete="street-address"
                    required
                  />
                </label>

                <label className="checkout-field">
                  City
                  <input
                    name="city"
                    value={address.city}
                    onChange={updateAddress}
                    maxLength={100}
                    autoComplete="address-level2"
                    required
                  />
                </label>

                <label className="checkout-field">
                  Country
                  <input
                    name="country"
                    value={address.country}
                    onChange={updateAddress}
                    maxLength={100}
                    autoComplete="country-name"
                    required
                  />
                </label>

                <label className="checkout-field checkout-field-full">
                  Postal code{" "}
                  <span className="checkout-optional">(optional)</span>
                  <input
                    name="postal_code"
                    value={address.postal_code}
                    onChange={updateAddress}
                    maxLength={20}
                    autoComplete="postal-code"
                  />
                </label>
              </div>
            )}

            <div className="checkout-divider" />

            <div className="checkout-section-heading">
              <span className="checkout-section-number">02</span>
              <div>
                <h2>Discount code</h2>
                <p>Have a coupon? Enter it below.</p>
              </div>
            </div>

            <label className="checkout-field">
              Coupon code{" "}
              <span className="checkout-optional">(optional)</span>
              <input
                value={couponCode}
                onChange={(event) => setCouponCode(event.target.value)}
                maxLength={50}
                placeholder="Enter coupon code"
                autoCapitalize="characters"
              />
            </label>

            <div className="checkout-divider" />

            <div className="checkout-section-heading">
              <span className="checkout-section-number">03</span>
              <div>
                <h2>Payment</h2>
                <p>
                  {isDigitalOnly
                    ? "Complete your digital order using simulated checkout."
                    : "Complete your order using the simulated checkout."}
                </p>
              </div>
            </div>

            <div className="checkout-payment-note">
              <span className="checkout-payment-icon">ⓘ</span>
              <div>
                <strong>Simulated payment</strong>
                <p>
                  This is a simulated transaction. No real payment will be
                  collected.
                </p>
              </div>
            </div>

            {message && (
              <p className="checkout-message" role="alert">
                {message}
              </p>
            )}

            <button
              className="checkout-button"
              type="submit"
              disabled={loading}
            >
              {loading ? "Processing your order..." : "Place order"}
            </button>

            <p className="checkout-submit-note">
              Your final price and coupon discount are verified when you
              place the order.
            </p>
          </form>
        </div>

        <aside className="checkout-card checkout-summary">
          <div className="checkout-summary-heading">
            <div>
              <div className="checkout-eyebrow">Order summary</div>
              <h2>Your items</h2>
            </div>

            <span className="checkout-item-count">
              {items.reduce(
                (count, item) => count + Number(item.quantity || 0),
                0
              )}{" "}
              items
            </span>
          </div>

          <div className="checkout-items">
            {items.map((item) => {
              const currency = String(item.currency || "USD").toUpperCase();

              return (
                <div
                  className="checkout-item"
                  key={item.digitalProductId || item.variantId}
                >
                  <div className="checkout-item-details">
                    <strong>
                      {item.name ||
                        item.productName ||
                        item.title ||
                        "Product"}
                    </strong>

                    <span>
                      {isDigitalOnly ? "Digital product · " : ""}
                      Quantity: {item.quantity}
                    </span>
                  </div>

                  <strong className="checkout-item-price">
                    {formatMoney(
                      Number(item.price || 0) *
                        Number(item.quantity || 0),
                      currency
                    )}
                  </strong>
                </div>
              );
            })}
          </div>

          <div className="checkout-summary-totals">
            {Object.entries(currencyTotals).map(([currency, total]) => (
              <div className="checkout-total-row" key={currency}>
                <span>Estimated subtotal ({currency})</span>
                <strong>{formatMoney(total, currency)}</strong>
              </div>
            ))}

            <div className="checkout-shipping-row">
              <span>{isDigitalOnly ? "Delivery" : "Shipping"}</span>
              <strong>{isDigitalOnly ? "Digital" : "Free"}</strong>
            </div>
          </div>

          <p className="checkout-summary-note">
            Final prices and any coupon discount are calculated by the
            database when you place your order.
          </p>

          <Link className="checkout-back-link" href="/cart">
            ← Back to cart
          </Link>
        </aside>
      </div>

      <footer className="checkout-footer">
        <span>OnionFrys</span>
        <span>Simulated checkout · No real payment collection</span>
      </footer>
    </section>
  );
}
