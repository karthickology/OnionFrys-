
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import {
  AddToCartButton,
  CartLink,
} from "@/components/cart-controls";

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
    <>
      <div className="catalog-controls">
        <label className="catalog-search">
          <span>Search products</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Try potato, desk, tee..."
          />
        </label>

        <label>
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

        <label>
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

        <CartLink />
      </div>

      <div className="catalog-result-line">
        <span>
          {loading
            ? "Updating products..."
            : `Showing ${products.length} of ${total} products`}
        </span>

        {hasFilters && (
          <button
            className="catalog-reset"
            type="button"
            onClick={clearFilters}
          >
            Clear filters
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
        <div className="product-grid">
          {products.map((product) => (
            <article className="product-card" key={product.id}>
              <Link
                className="product-image-wrap"
                href={`/products/${product.slug}`}
              >
                {product.image?.url ? (
                  <img
                    src={product.image.url}
                    alt={product.image.alt || product.name}
                  />
                ) : (
                  <div
                    className="product-image-placeholder"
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
                  <span className="product-featured">
                    Featured
                  </span>
                )}
              </Link>

              <div className="product-card-body">
                <div className="product-card-category">
                  {product.categoryNames?.join(" · ") || "OnionFrys"}
                </div>

                <Link
                  href={`/products/${product.slug}`}
                  className="product-card-title"
                >
                  {product.name}
                </Link>

                <p>
                  {product.description ||
                    "A little something from OnionFrys."}
                </p>

                <div className="product-card-bottom">
                  <div>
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
                  </div>

                  <Link
                    className="product-view-link"
                    href={`/products/${product.slug}`}
                  >
                    View item ↗
                  </Link>
                </div>

                <AddToCartButton product={product} />
              </div>
            </article>
          ))}
        </div>
      ) : !loading ? (
        <div className="catalog-empty">
          <span>🥔</span>
          <h2>No products found</h2>
          <p>Try another search or clear your filters.</p>
        </div>
      ) : null}

      {hasMore && products.length > 0 && (
        <div className="catalog-load-more">
          <button
            type="button"
            onClick={loadMore}
            disabled={loadingMore || loading}
          >
            {loadingMore ? "Loading..." : "Load more products"}
          </button>
        </div>
      )}
    </>
  );
}
