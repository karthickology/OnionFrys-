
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
          ? saved.filter((id) =>
              products.some((product) => product.id === id)
            ).slice(0, MAX_COMPARE_PRODUCTS)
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
    .map((id) => allProducts.find((product) => product.id === id))
    .filter(Boolean);

  function toggleProduct(productId) {
    setShowComparison(false);
    setMessage("");

    setSelectedIds((current) => {
      let updated;

      if (current.includes(productId)) {
        updated = current.filter((id) => id !== productId);
      } else {
        if (current.length >= MAX_COMPARE_PRODUCTS) {
          setMessage("You can compare up to 3 products at a time.");
          return current;
        }

        updated = [...current, productId];
      }

      localStorage.setItem(
        COMPARE_STORAGE_KEY,
        JSON.stringify(updated)
      );

      return updated;
    });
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
          Compare products.<br />
          <em>Choose better.</em>
        </h1>

        <p>
          Select up to three products and compare their details
          side by side.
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
              <h2>Select products</h2>
              <p>Choose at least two products to get started.</p>
            </div>

            <span className="compare-count">
              {selectedIds.length} / {MAX_COMPARE_PRODUCTS} selected
            </span>
          </div>

          {allProducts.length === 0 ? (
            <div className="compare-empty">
              <h2>No published products available</h2>
              <p>Publish products in your admin panel to compare them.</p>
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
                    <button
                      type="button"
                      className="compare-select-toggle"
                      onClick={() => toggleProduct(product.id)}
                      disabled={disabled}
                      aria-pressed={selected}
                    >
                      <span className="compare-checkbox">
                        {selected ? "✓" : ""}
                      </span>
                      {selected ? "Selected" : "Select"}
                    </button>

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
                        {product.categoryNames?.join(" · ") || "OnionFrys"}
                      </span>

                      <h3>{product.name}</h3>

                      <strong>
                        {formatPrice(product.price, product.currency)}
                      </strong>

                      <Link
                        href={`/products/${product.slug}`}
                        className="compare-product-link"
                      >
                        View product →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="compare-selection-footer">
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
              Compare selected ({selectedIds.length}) →
            </button>
          </div>
        </section>
      ) : (
        <section className="compare-content">
          <div className="compare-section-heading">
            <div>
              <h2>Your comparison</h2>
              <p>Review your selected products side by side.</p>
            </div>

            <button
              type="button"
              className="compare-back-button"
              onClick={() => setShowComparison(false)}
            >
              ← Change selection
            </button>
          </div>

          <div className="compare-table-wrap">
            <table className="compare-table">
              <tbody>
                <tr>
                  <th>Product</th>
                  {selectedProducts.map((product) => (
                    <td key={product.id}>
                      <div className="compare-product">
                        {product.image?.url ? (
                          <img
                            src={product.image.url}
                            alt={product.image.alt || product.name}
                          />
                        ) : (
                          <div className="compare-image-placeholder">
                            🛍️
                          </div>
                        )}

                        <h3>{product.name}</h3>

                        <Link href={`/products/${product.slug}`}>
                          View product →
                        </Link>
                      </div>
                    </td>
                  ))}
                </tr>

                <tr>
                  <th>Price</th>
                  {selectedProducts.map((product) => (
                    <td key={product.id}>
                      <strong>
                        {formatPrice(product.price, product.currency)}
                      </strong>
                      {product.compare_at_price &&
                        Number(product.compare_at_price) >
                          Number(product.price) && (
                          <del>
                            {formatPrice(
                              product.compare_at_price,
                              product.currency
                            )}
                          </del>
                        )}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th>Category</th>
                  {selectedProducts.map((product) => (
                    <td key={product.id}>
                      {product.categoryNames?.join(", ") || "Uncategorised"}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th>Description</th>
                  {selectedProducts.map((product) => (
                    <td key={product.id}>
                      {product.description || "No description available."}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th>Availability</th>
                  {selectedProducts.map((product) => (
                    <td key={product.id}>
                      {product.stock === null
                        ? "Not specified"
                        : Number(product.stock) > 0
                          ? `In stock (${product.stock})`
                          : "Out of stock"}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th>Featured</th>
                  {selectedProducts.map((product) => (
                    <td key={product.id}>
                      {product.is_featured ? "Yes" : "No"}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      <footer className="catalog-footer">
        <span>onionfrys. — Growth Engineering sandbox</span>
        <Link href="/">Back home</Link>
      </footer>
    </main>
  );
}
