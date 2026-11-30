
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import "./compare.css"; 

const COMPARE_STORAGE_KEY = "onionfrys_compare_v1";
const MAX_COMPARE_PRODUCTS = 3;

export default function ComparePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadComparison() {
      try {
        const savedIds = JSON.parse(
          localStorage.getItem(COMPARE_STORAGE_KEY) || "[]"
        );

        if (!Array.isArray(savedIds) || savedIds.length === 0) {
          setProducts([]);
          setLoading(false);
          return;
        }

        const response = await fetch("/api/products/compare", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            productIds: savedIds.slice(0, MAX_COMPARE_PRODUCTS),
          }),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Unable to load products.");
        }

        setProducts(result.products || []);
      } catch (error) {
        console.error("Comparison loading error:", error);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    }

    loadComparison();
  }, []);

  function removeProduct(productId) {
    const updated = products.filter(
      (product) => product.id !== productId
    );

    setProducts(updated);

    localStorage.setItem(
      COMPARE_STORAGE_KEY,
      JSON.stringify(updated.map((product) => product.id))
    );
  }

  function clearComparison() {
    setProducts([]);
    localStorage.removeItem(COMPARE_STORAGE_KEY);
  }

  if (loading) {
    return (
      <main className="compare-page">
        <p>Loading product comparison...</p>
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
          <Link href="/products">Continue shopping</Link>
          <Link href="/account">My account</Link>
        </nav>
      </header>

      <section className="compare-intro">
        <div className="catalog-eyebrow">
          MAKE A BETTER CHOICE
        </div>

        <h1>
          Compare your <em>shortlist.</em>
        </h1>

        <p>
          Review product details side by side before making
          your decision.
        </p>
      </section>

      {products.length === 0 ? (
        <section className="compare-empty">
          <span>⚖️</span>
          <h2>No products to compare</h2>
          <p>
            Choose at least two products from the catalogue
            to compare them here.
          </p>
          <Link href="/products" className="compare-primary-button">
            Browse products →
          </Link>
        </section>
      ) : (
        <section className="compare-content">
          <div className="compare-toolbar">
            <strong>
              {products.length} of {MAX_COMPARE_PRODUCTS} products
            </strong>

            <div>
              <button type="button" onClick={clearComparison}>
                Clear all
              </button>
              <Link href="/products">Add more products</Link>
            </div>
          </div>

          <div className="compare-table-wrap">
            <table className="compare-table">
              <tbody>
                <tr>
                  <th>Product</th>

                  {products.map((product) => (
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

                        <button
                          type="button"
                          onClick={() => removeProduct(product.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  ))}
                </tr>

                <tr>
                  <th>Price</th>
                  {products.map((product) => (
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
                  {products.map((product) => (
                    <td key={product.id}>
                      {product.categoryNames?.join(", ") || "Uncategorised"}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th>Description</th>
                  {products.map((product) => (
                    <td key={product.id}>
                      {product.description || "No description available."}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th>Availability</th>
                  {products.map((product) => (
                    <td key={product.id}>
                      {Number(product.stock || 0) > 0
                        ? `In stock (${product.stock})`
                        : "Out of stock"}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th>Featured</th>
                  {products.map((product) => (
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
