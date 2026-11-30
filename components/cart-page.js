
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import {
  cartEventName,
  readCart,
  removeCartItem,
  updateCartItem,
} from "@/lib/cart-storage";

export default function CartPage() {
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const refresh = () => setItems(readCart());

    refresh();
    setReady(true);

    const eventName = cartEventName();

    window.addEventListener(eventName, refresh);
    window.addEventListener("storage", refresh);

    return () => {
      window.removeEventListener(eventName, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const currencyTotals = useMemo(() => {
    return items.reduce((totals, item) => {
      const currency = item.currency || "USD";

      totals[currency] =
        (totals[currency] || 0) +
        Number(item.price || 0) *
          Number(item.quantity || 0);

      return totals;
    }, {});
  }, [items]);

  function changeQuantity(item, value) {
    const stock = Number(item.stock);
    const maxStock =
      Number.isFinite(stock) && stock > 0 ? stock : 1;

    const quantity = Math.max(
      1,
      Math.min(Math.floor(Number(value) || 1), maxStock)
    );

    updateCartItem(item.variantId, quantity);
    setItems(readCart());
  }

  function removeItem(item) {
    removeCartItem(item.variantId);
    setItems(readCart());
  }

  return (
    <main className="cart-page">
      <div className="cart-topbar">
        <Link href="/products">← Continue shopping</Link>
        <Link href="/" className="cart-brand">
          onion<span>frys.</span>
        </Link>
      </div>

      <div className="cart-heading">
        <div>
          <span className="cart-eyebrow">YOUR SELECTION</span>
          <h1>Your cart.</h1>
        </div>
        {ready && items.length > 0 && (
          <span className="cart-item-count">
            {items.reduce(
              (sum, item) => sum + Number(item.quantity || 0),
              0
            )}{" "}
            items
          </span>
        )}
      </div>

      {!ready ? (
        <p>Loading cart…</p>
      ) : items.length === 0 ? (
        <section className="cart-empty">
          <div className="cart-empty-icon">🛍️</div>
          <h2>Your cart is empty.</h2>
          <p>Discover something worth adding.</p>
          <Link href="/products" className="cart-primary-link">
            Explore products
          </Link>
        </section>
      ) : (
        <div className="cart-layout">
          <section className="cart-items">
            <div className="cart-section-heading">
              <h2>Shopping bag</h2>
              <span>{items.length} products</span>
            </div>

            {items.map((item) => (
              <article
                className="cart-item"
                key={item.variantId}
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.imageAlt || item.name}
                  />
                ) : (
                  <div className="cart-image-placeholder">
                    🛍️
                  </div>
                )}

                <div className="cart-item-info">
                  <Link
                    href={`/products/${item.slug}`}
                    className="cart-item-name"
                  >
                    {item.name}
                  </Link>

                  <p>
                    {item.sku
                      ? `SKU: ${item.sku}`
                      : "Standard item"}
                  </p>

                  <strong className="cart-item-unit-price">
                    {formatPrice(item.price, item.currency)}
                  </strong>

                  <div className="cart-item-actions">
                    <div className="cart-quantity-control">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}`}
                        disabled={Number(item.quantity) <= 1}
                        onClick={() =>
                          changeQuantity(
                            item,
                            Number(item.quantity) - 1
                          )
                        }
                      >
                        −
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.name}`}
                        disabled={
                          Number(item.quantity) >=
                          Number(item.stock)
                        }
                        onClick={() =>
                          changeQuantity(
                            item,
                            Number(item.quantity) + 1
                          )
                        }
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      className="cart-remove-button"
                      onClick={() => removeItem(item)}
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <strong className="cart-item-total">
                  {formatPrice(
                    Number(item.price) * Number(item.quantity),
                    item.currency
                  )}
                </strong>
              </article>
            ))}
          </section>

          <aside className="cart-summary">
            <span className="cart-eyebrow">YOUR ORDER</span>
            <h2>Order summary.</h2>

            {Object.entries(currencyTotals).map(
              ([currency, total]) => (
                <div className="cart-summary-total" key={currency}>
                  <span>Subtotal ({currency})</span>
                  <strong>{formatPrice(total, currency)}</strong>
                </div>
              )
            )}

            <p>
              Shipping, discounts and final prices are
              calculated at checkout.
            </p>

            <Link
              href="/checkout"
              className="cart-primary-link"
            >
              Proceed to checkout →
            </Link>

            <div className="cart-summary-note">
              <span>✓</span>
              <p>Final stock and pricing are verified at checkout.</p>
            </div>

            <Link
              href="/products"
              className="cart-summary-continue"
            >
              Continue shopping
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}
