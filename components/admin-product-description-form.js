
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

  async function handleSubmit(event) {
    event.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const result = await updateProductDescription(
        product.id,
        description
      );

      setMessage(result.message);

      if (result.success) {
        router.refresh();
      }
    } catch {
      setMessage("Unable to save the description. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="admin-card">
      <label htmlFor="product-description">
        Product description
      </label>

      <textarea
        id="product-description"
        name="description"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        rows={7}
        placeholder="Write a description for this product..."
      />

      <button
        className="button primary"
        type="submit"
        disabled={loading}
      >
        {loading ? "Saving..." : "Save description"}
      </button>

      {message && (
        <p role="status" className="muted">
          {message}
        </p>
      )}
    </form>
  );
}
