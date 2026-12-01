
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createProduct } from "@/app/admin/actions";

export default function AdminProductForm() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const form = event.currentTarget;

    try {
      const result = await createProduct({
        name: form.name.value,
        slug: form.slug.value,
        description: form.description.value,
        price: form.price.value,
        compare_at_price: form.compare_at_price.value,
        currency: form.currency.value,
        status: form.status.value,
        is_featured: form.is_featured.checked,
      });

      if (!result.success) {
        setMessage(result.message);
        return;
      }

      setMessage("Product created successfully.");
      router.push("/admin/products");
      router.refresh();
    } catch {
      setMessage("Unable to create product. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="admin-product-editor-form">
      <section className="admin-product-form-section">
        <div className="admin-product-form-section-heading">
          <span className="admin-product-section-number">01</span>
          <div>
            <h2>Product information</h2>
            <p>Set the name and URL for your product.</p>
          </div>
        </div>

        <div className="admin-product-form-fields">
          <label className="admin-product-field">
            <span>Product name <b>*</b></span>
            <input
              name="name"
              placeholder="e.g. Everyday Essential Tee"
              required
            />
          </label>

          <label className="admin-product-field">
            <span>Product slug <b>*</b></span>
            <input
              name="slug"
              placeholder="everyday-essential-tee"
              required
            />
            <small>Used in the product page URL.</small>
          </label>

          <label className="admin-product-field admin-product-field-full">
            <span>Description</span>
            <textarea
              name="description"
              rows={6}
              placeholder="Describe the product, its features and what makes it useful..."
            />
            <small>This description appears on your product page.</small>
          </label>
        </div>
      </section>

      <section className="admin-product-form-section">
        <div className="admin-product-form-section-heading">
          <span className="admin-product-section-number">02</span>
          <div>
            <h2>Pricing</h2>
            <p>Set your selling price and optional original price.</p>
          </div>
        </div>

        <div className="admin-product-form-fields">
          <label className="admin-product-field">
            <span>Selling price <b>*</b></span>
            <input
              name="price"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="24.00"
              required
            />
          </label>

          <label className="admin-product-field">
            <span>Compare-at price</span>
            <input
              name="compare_at_price"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="29.00"
            />
            <small>Optional. Must be higher than the selling price.</small>
          </label>

          <label className="admin-product-field">
            <span>Currency</span>
            <select name="currency" defaultValue="AED">
              <option value="AED">AED — UAE Dirham</option>
              <option value="USD">USD — US Dollar</option>
            </select>
          </label>
        </div>
      </section>

      <section className="admin-product-form-section">
        <div className="admin-product-form-section-heading">
          <span className="admin-product-section-number">03</span>
          <div>
            <h2>Publishing</h2>
            <p>Choose whether this product is visible on your storefront.</p>
          </div>
        </div>

        <div className="admin-product-form-fields">
          <label className="admin-product-field">
            <span>Publication status</span>
            <select name="status" defaultValue="draft">
              <option value="draft">Draft — not published</option>
              <option value="published">Published — visible on store</option>
            </select>
          </label>

          <label className="admin-product-feature-option">
            <input name="is_featured" type="checkbox" />
            <span>
              <strong>Featured product</strong>
              <small>Highlight this product in featured sections.</small>
            </span>
          </label>
        </div>
      </section>

      <div className="admin-product-form-footer">
        <p>Fields marked * are required.</p>

        <button
          className="button primary"
          type="submit"
          disabled={loading}
        >
          {loading ? "Creating product..." : "Create product"}
        </button>
      </div>

      {message && (
        <p role="status" className="admin-product-form-message">
          {message}
        </p>
      )}
    </form>
  );
}
