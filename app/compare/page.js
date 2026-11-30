
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import "./compare.css";

const COMPARE_STORAGE_KEY = "onionfrys_compare_v1";
const MAX_COMPARE_PRODUCTS = 3;

export default function ComparePage() {
  const [allProducts, setAllProducts] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showComparison, setShowComparison] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadProducts() {
      try {
        const saved = JSON.parse(
          localStorage.getItem(COMPARE_STORAGE_KEY) || "[]"
        );

        const response = await fetch("/api/products/compare");

        if (!response.ok) {
          throw new Error("Unable to load products.");
        }

        const result = await response.json();
        const products = result.products || [];

        const validIds = Array.isArray(saved)
          ? saved
              .filter((id) =>
                products.some((product) => product.id === id)
              )
              .slice(0, MAX_COMPARE_PRODUCTS)
          : [];

        setAllProducts(products);
        setSelectedIds(validIds);

        localStorage.setItem(
          COMPARE_STORAGE_KEY,
          JSON.stringify(validIds)
        );
      } catch (error) {
        console.error("Compare page error:", error);
        setMessage("Unable to load products. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  const selectedProducts = selectedIds
    .map((id) =>
      allProducts.find((product) => product.id === id)
    )
    .filter(Boolean);

  function toggleProduct(productId) {
    setShowComparison(false);
    setMessage("");

    let updated;

    if (selectedIds.includes(productId)) {
      updated = selectedIds.filter((id) => id !== productId);
    } else {
      if (selectedIds.length >= MAX_COMPARE_PRODUCTS) {
        setMessage("You can compare up to 3 products at a time.");
        return;
      }

      updated = [...selectedIds, productId];
    }

    setSelectedIds(updated);

    localStorage.setItem(
      COMPARE_STORAGE_KEY,
      JSON.stringify(updated)
    );
  }

  function clearSelection() {
    setSelectedIds([]);
    setShowComparison(false);
    setMessage("");
    localStorage.removeItem(COMPARE_STORAGE_KEY);
  }

  function startComparison() {
    if (selectedIds.length < 2) {
      setMessage("Select at least 2 products to compare.");
      return;
    }

    setMessage("");
    setShowComparison(true);
  }

  if (loading) {
    return (
      <main className="compare-page">
        <p className="compare-loading">Loading products...</p>
      </main>
    );
  }

  return (
    <main className="compare-page">
      <header className="compare-header">
        <Link href="/" className="catalog-brand">
          onion<span>frys.</span>
        </Link>

        <nav>
          <Link href="/">Home</Link>
          <Link href="/products">Shop</Link>
          <Link href="/compare" className="compare-nav-active">
            Compare
          </Link>
          <Link href="/account">My account</Link>
        </nav>
      </header>

      <section className="compare-intro">
        <div className="catalog-eyebrow">
          ONIONFRYS PRODUCT TOOLS
        </div>

        <h1>
          Compare products.
          <br />
          <em>Choose better.</em>
        </h1>

        <p>
          Find the right product by comparing features, prices
          and availability in one place.
        </p>
      </section>

      {message && (
        <div className="compare-message" role="status">
          {message}
        </div>
      )}

      {!showComparison ? (
        <section className="compare-selection">
          <div className="compare-section-heading">
            <div>
              <h2>Choose your products</h2>
              <p>Select at least two products to compare.</p>
            </div>

            <span className="compare-count">
              {selectedIds.length} of {MAX_COMPARE_PRODUCTS} selected
            </span>
          </div>

          {allProducts.length === 0 ? (
            <div className="compare-empty">
              <h2>No published products available</h2>
              <p>
                Publish products in your admin panel to compare them.
              </p>
              <Link href="/products">Browse catalogue</Link>
            </div>
          ) : (
            <div className="compare-selection-grid">
              {allProducts.map((product) => {
                const selected = selectedIds.includes(product.id);
                const disabled =
                  !selected &&
                  selectedIds.length >= MAX_COMPARE_PRODUCTS;

                return (
                  <article
                    key={product.id}
                    className={`compare-select-card ${
                      selected ? "is-selected" : ""
                    }`}
                  >
                    <Link
                      href={`/products/${product.slug}`}
                      className="compare-select-image"
                    >
                      {product.image?.url ? (
                        <img
                          src={product.image.url}
                          alt={product.image.alt || product.name}
                        />
                      ) : (
                        <span>🛍️</span>
                      )}
                    </Link>

                    <div className="compare-select-info">
                      <span className="compare-category">
                        {product.categoryNames?.join(" · ") ||
                          "OnionFrys"}
                      </span>

                      <h3>{product.name}</h3>

                      <strong className="compare-select-price">
                        {formatPrice(product.price, product.currency)}
                      </strong>

                      <button
                        type="button"
                        className="compare-select-toggle"
                        onClick={() => toggleProduct(product.id)}
                        disabled={disabled}
                        aria-pressed={selected}
                      >
                        <span className="compare-checkbox">
                          {selected ? "✓" : "+"}
                        </span>
                        {selected ? "Selected" : "Add to comparison"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="compare-selection-footer">
            <p>
              {selectedIds.length === 0
                ? "Select products to begin."
                : `${selectedIds.length} product${selectedIds.length === 1 ? "" : "s"} selected`}
            </p>

            <div className="compare-selection-actions">
              <button
                type="button"
                className="compare-clear-button"
                onClick={clearSelection}
                disabled={selectedIds.length === 0}
              >
                Clear selection
              </button>

              <button
                type="button"
                className="compare-primary-button"
                onClick={startComparison}
                disabled={selectedIds.length < 2}
              >
                Compare selected →
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="compare-content">
          <div className="compare-section-heading">
            <div>
              <h2>Product comparison</h2>
              <p>
                Review your selected products side by side.
              </p>
            </div>

            <button
              type="button"
              className="compare-back-button"
              onClick={() => setShowComparison(false)}
            >
              ← Change selection
            </button>
          </div>

          <div className="compare-product-grid">
            {selectedProducts.map((product) => (
              <article
                className="compare-product-card"
                key={product.id}
              >
                <Link
                  href={`/products/${product.slug}`}
                  className="compare-product-image"
                >
                  {product.image?.url ? (
                    <img
                      src={product.image.url}
                      alt={product.image.alt || product.name}
                    />
                  ) : (
                    <span>🛍️</span>
                  )}
                </Link>

                <div className="compare-product-card-body">
                  <span className="compare-category">
                    {product.categoryNames?.join(" · ") ||
                      "OnionFrys"}
                  </span>

                  <h3>{product.name}</h3>

                  <strong className="compare-product-price">
                    {formatPrice(product.price, product.currency)}
                  </strong>

                  {product.compare_at_price &&
                    Number(product.compare_at_price) >
                      Number(product.price) && (
                      <del className="compare-original-price">
                        {formatPrice(
                          product.compare_at_price,
                          product.currency
                        )}
                      </del>
                    )}

                  <Link
                    href={`/products/${product.slug}`}
                    className="compare-view-link"
                  >
                    View product →
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <section className="compare-specs-section">
            <div className="compare-specs-heading">
              <span>PRODUCT DETAILS</span>
              <h3>Compare specifications</h3>
            </div>

            <div className="compare-specs">
              <div className="compare-spec-row">
                <div className="compare-spec-label">Price</div>
                {selectedProducts.map((product) => (
                  <div className="compare-spec-value" key={product.id}>
                    <strong>
                      {formatPrice(product.price, product.currency)}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="compare-spec-row">
                <div className="compare-spec-label">Category</div>
                {selectedProducts.map((product) => (
                  <div className="compare-spec-value" key={product.id}>
                    {product.categoryNames?.join(", ") ||
                      "Uncategorised"}
                  </div>
                ))}
              </div>

              <div className="compare-spec-row">
                <div className="compare-spec-label">Availability</div>
                {selectedProducts.map((product) => (
                  <div className="compare-spec-value" key={product.id}>
                    <span
                      className={`compare-stock ${
                        product.stock === null
                          ? "is-unknown"
                          : Number(product.stock) > 0
                            ? "is-available"
                            : "is-unavailable"
                      }`}
                    >
                      {product.stock === null
                        ? "Not specified"
                        : Number(product.stock) > 0
                          ? `In stock (${product.stock})`
                          : "Out of stock"}
                    </span>
                  </div>
                ))}
              </div>

              <div className="compare-spec-row">
                <div className="compare-spec-label">Featured</div>
                {selectedProducts.map((product) => (
                  <div className="compare-spec-value" key={product.id}>
                    {product.is_featured ? "Yes" : "No"}
                  </div>
                ))}
              </div>

              <div className="compare-spec-row compare-description-row">
                <div className="compare-spec-label">Description</div>
                {selectedProducts.map((product) => (
                  <div className="compare-spec-value" key={product.id}>
                    {product.description ||
                      "No description available."}
                  </div>
                ))}
              </div>
            </div>
          </section>
        </section>
      )}

      <footer className="catalog-footer">
        <span>onionfrys. — Growth Engineering sandbox</span>
        <Link href="/">Back home</Link>
      </footer>
    </main>
  );
}
