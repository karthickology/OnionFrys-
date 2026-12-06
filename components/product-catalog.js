
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import {
  AddToCartButton,
  CartLink,
} from "@/components/cart-controls";

function ProductCard({ product, index }) {
  const hasDiscount =
    product.compare_at_price &&
    Number(product.compare_at_price) > Number(product.price);

  const category =
    product.categoryNames?.join(" · ") || "OnionFrys";

  return (
    <article
      className="product-card of-catalog-card"
      style={{ "--catalog-card-index": index }}
    >
      <div className="of-catalog-card-visual">
        <Link
          className="product-image-wrap of-catalog-card-image"
          href={`/products/${product.slug}`}
          aria-label={`View ${product.name}`}
        >
          {product.image?.url ? (
            <img
              src={product.image.url}
              alt={product.image.alt || product.name}
              loading={index < 4 ? "eager" : "lazy"}
            />
          ) : (
            <div
              className="product-image-placeholder of-catalog-placeholder"
              aria-label="No product image"
            >
              <span>
                {product.categoryNames?.[0] === "Apparel"
                  ? "👕"
                  : product.categoryNames?.[0] === "Desk & Tech"
                    ? "🖥️"
                    : "🥔"}
              </span>
              <small>ONIONFRYS OBJECT</small>
            </div>
          )}

          {product.is_featured && (
            <span className="product-featured of-catalog-featured">
              Featured find
            </span>
          )}

          <span className="of-catalog-image-arrow" aria-hidden="true">
            ↗
          </span>
        </Link>
      </div>

      <div className="product-card-body of-catalog-card-body">
        <div className="product-card-category of-catalog-card-category">
          {category}
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="product-card-title of-catalog-card-title"
        >
          {product.name}
        </Link>

        <p className="of-catalog-card-description">
          {product.description ||
            "A little something from OnionFrys."}
        </p>

        <div className="product-card-bottom of-catalog-card-bottom">
          <div className="of-catalog-price">
            <strong>
              {formatPrice(product.price, product.currency)}
            </strong>

            {hasDiscount && (
              <del>
                {formatPrice(
                  product.compare_at_price,
                  product.currency
                )}
              </del>
            )}
          </div>

          <Link
            className="product-view-link of-catalog-view-link"
            href={`/products/${product.slug}`}
            aria-label={`View ${product.name}`}
          >
            Details <span aria-hidden="true">↗</span>
          </Link>
        </div>

        <AddToCartButton
          product={product}
          className="of-catalog-add-button"
        />
      </div>
    </article>
  );
}

export default function ProductCatalog({
  products: initialProducts = [],
  categories = [],
  initialCategory = "",
  initialTotal = 0,
  initialHasMore = false,
}) {
  const [products, setProducts] = useState(initialProducts);
  const [total, setTotal] = useState(initialTotal);
  const [hasMore, setHasMore] = useState(initialHasMore);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState("featured");

  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setLoading(true);
      setLoadingMore(false);
      setError("");

      try {
        const params = new URLSearchParams({
          page: "1",
          category,
          search,
          sort,
        });

        const response = await fetch(
          `/api/catalog?${params.toString()}`,
          { signal: controller.signal }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to load products.");
        }

        setProducts(data.products || []);
        setTotal(data.total || 0);
        setHasMore(Boolean(data.hasMore));
        setPage(1);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load products.");
          setProducts([]);
          setTotal(0);
          setHasMore(false);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, category, sort]);

  async function loadMore() {
    if (loadingMore || loading || !hasMore) return;

    const nextPage = page + 1;

    setLoadingMore(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(nextPage),
        category,
        search,
        sort,
      });

      const response = await fetch(
        `/api/catalog?${params.toString()}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load more products.");
      }

      setProducts((current) => [
        ...current,
        ...(data.products || []),
      ]);

      setPage(nextPage);
      setTotal(data.total || 0);
      setHasMore(Boolean(data.hasMore));
    } catch (err) {
      setError(err.message || "Unable to load more products.");
    } finally {
      setLoadingMore(false);
    }
  }

  function clearFilters() {
    setSearch("");
    setCategory("");
    setSort("featured");
  }

  const hasFilters =
    search.trim() !== "" ||
    category !== "" ||
    sort !== "featured";

  return (
    <div className="of-catalog-browser">
      <div className="catalog-controls of-catalog-toolbar">
        <label className="catalog-search of-catalog-search">
          <span>Search the collection</span>
          <div className="of-catalog-input-wrap">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Try potato, desk, tee..."
              aria-label="Search products"
            />
          </div>
        </label>

        <label className="of-catalog-select">
          <span>Category</span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">All categories</option>

            {categories.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label className="of-catalog-select">
          <span>Sort by</span>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="featured">Featured first</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </label>

        <div className="of-catalog-cart">
          <CartLink />
        </div>
      </div>

      <div className="catalog-result-line of-catalog-result-line">
        <span aria-live="polite">
          {loading
            ? "Updating the collection..."
            : `Showing ${products.length} of ${total} products`}
        </span>

        {hasFilters && (
          <button
            className="catalog-reset of-catalog-reset"
            type="button"
            onClick={clearFilters}
          >
            Clear filters <span aria-hidden="true">×</span>
          </button>
        )}
      </div>

      {error && (
        <div className="catalog-notice" role="alert">
          <strong>Something went wrong.</strong>
          <p>{error}</p>
        </div>
      )}

      {products.length > 0 ? (
        <div
          className={`product-grid of-catalog-grid ${
            loading ? "is-updating" : ""
          }`}
          aria-busy={loading}
        >
          {products.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              index={index}
            />
          ))}
        </div>
      ) : !loading ? (
        <div className="catalog-empty of-catalog-empty">
          <span>🥔</span>
          <span className="of-catalog-kicker">NOTHING HERE JUST YET</span>
          <h2>No products found.</h2>
          <p>Try another search or clear your filters.</p>
          {hasFilters && (
            <button type="button" onClick={clearFilters}>
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <div className="of-catalog-loading" role="status">
          Updating the collection...
        </div>
      )}

      {hasMore && products.length > 0 && (
        <div className="catalog-load-more of-catalog-load-more">
          <button
            type="button"
            onClick={loadMore}
            disabled={loadingMore || loading}
          >
            {loadingMore ? "Loading..." : "Load more products"}
            {!loadingMore && <span aria-hidden="true"> ↓</span>}
          </button>
        </div>
      )}
    </div>
  );
}
