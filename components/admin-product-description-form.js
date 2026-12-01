
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateProductDescription } from "@/app/admin/actions";

export default function AdminProductDescriptionForm({ product }) {
  const router = useRouter();

  const [description, setDescription] = useState(
    product.description || ""
  );
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setSaved(false);

    try {
      const result = await updateProductDescription(
        product.id,
        description
      );

      setMessage(result.message);

      if (result.success) {
        setSaved(true);
        router.refresh();
      }
    } catch {
      setMessage("Unable to save the description. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="admin-product-editor-form"
    >
      <section className="admin-product-form-section">
        <div className="admin-product-form-section-heading">
          <span className="admin-product-section-number">01</span>
          <div>
            <h2>Product description</h2>
            <p>
              Update the information customers see on this product page.
            </p>
          </div>
        </div>

        <div className="admin-product-form-fields">
          <label className="admin-product-field admin-product-field-full">
            <span>Description</span>

            <textarea
              name="description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={9}
              placeholder="Write a clear and useful product description..."
            />

            <small>
              Use this space to explain the product, its features and benefits.
            </small>
          </label>
        </div>
      </section>

      <div className="admin-product-form-footer">
        <p>Changes are saved directly to this product.</p>

        <button
          className="button primary"
          type="submit"
          disabled={loading}
        >
          {loading ? "Saving changes..." : "Save description"}
        </button>
      </div>

      {message && (
        <p
          role="status"
          className={
            saved
              ? "admin-product-form-message success"
              : "admin-product-form-message"
          }
        >
          {message}
        </p>
      )}
    </form>
  );
}
