
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateProductDetails } from "@/app/admin/actions";

export default function AdminProductDescriptionForm({ product }) {
  const router = useRouter();

  const [form, setForm] = useState({
    name: product.name || "",
    slug: product.slug || "",
    description: product.description || "",
    seo_title: product.seo_title || "",
    seo_description: product.seo_description || "",
  });

  const [images, setImages] = useState(product.images || []);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  function updateImageAlt(id, value) {
    setImages((current) =>
      current.map((image) =>
        image.id === id ? { ...image, alt_text: value } : image
      )
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setSaved(false);

    try {
      const result = await updateProductDetails(product.id, {
        ...form,
        image_alt_texts: images.map((image) => ({
          id: image.id,
          alt_text: image.alt_text || "",
        })),
      });

      setMessage(result.message);

      if (result.success) {
        setSaved(true);
        router.replace(`/admin/products/${result.product.slug}`);
        router.refresh();
      }
    } catch {
      setMessage("Unable to save product details. Please try again.");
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
            <p>Manage the product name, URL and customer-facing description.</p>
          </div>
        </div>

        <div className="admin-product-form-fields">
          <label className="admin-product-field">
            <span>Product name <b>*</b></span>
            <input
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              required
              maxLength={200}
            />
          </label>

          <label className="admin-product-field">
            <span>URL slug <b>*</b></span>
            <input
              value={form.slug}
              onChange={(event) =>
                updateField(
                  "slug",
                  event.target.value
                    .toLowerCase()
                    .trim()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-|-$/g, "")
                )
              }
              required
            />
            <small>Product URL: /products/{form.slug || "your-product"}</small>
          </label>

          <label className="admin-product-field admin-product-field-full">
            <span>Product description</span>
            <textarea
              value={form.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              rows={9}
              placeholder="Write a clear and useful product description..."
            />
            <small>This is the main description customers see on the product page.</small>
          </label>
        </div>
      </section>

      <section className="admin-product-form-section">
        <div className="admin-product-form-section-heading">
          <span className="admin-product-section-number">02</span>
          <div>
            <h2>Search engine optimization</h2>
            <p>Customize the title and summary search engines can use.</p>
          </div>
        </div>

        <div className="admin-product-form-fields">
          <label className="admin-product-field admin-product-field-full">
            <span>SEO title</span>
            <input
              value={form.seo_title}
              onChange={(event) =>
                updateField("seo_title", event.target.value)
              }
              maxLength={70}
              placeholder={`${form.name || "Product name"} | OnionFrys`}
            />
            <small>
              {form.seo_title.length}/70 characters. Leave blank to use the product name.
            </small>
          </label>

          <label className="admin-product-field admin-product-field-full">
            <span>Meta description</span>
            <textarea
              value={form.seo_description}
              onChange={(event) =>
                updateField("seo_description", event.target.value)
              }
              rows={4}
              maxLength={160}
              placeholder="Summarize this product clearly for search results."
            />
            <small>
              {form.seo_description.length}/160 characters. Leave blank to use the product description.
            </small>
          </label>
        </div>
      </section>

      <section className="admin-product-form-section">
        <div className="admin-product-form-section-heading">
          <span className="admin-product-section-number">03</span>
          <div>
            <h2>Image accessibility and SEO</h2>
            <p>Add meaningful descriptions to your existing product images.</p>
          </div>
        </div>

        {images.length === 0 ? (
          <p className="muted">No product images have been added yet.</p>
        ) : (
          <div className="admin-product-form-fields">
            {images.map((image, index) => (
              <div
                key={image.id}
                className="admin-product-field admin-product-field-full"
                style={{
                  display: "grid",
                  gridTemplateColumns: "110px minmax(0, 1fr)",
                  gap: 16,
                  alignItems: "center",
                  padding: 14,
                  border: "1px solid #e5e7eb",
                  borderRadius: 12,
                  background: "#fff",
                }}
              >
                <img
                  src={image.url}
                  alt={image.alt_text || `${form.name} image ${index + 1}`}
                  style={{
                    width: 110,
                    height: 110,
                    objectFit: "cover",
                    borderRadius: 8,
                    background: "#f5f5f5",
                  }}
                />

                <label className="admin-product-field">
                  <span>Image {index + 1} alt text</span>
                  <input
                    value={image.alt_text || ""}
                    onChange={(event) =>
                      updateImageAlt(image.id, event.target.value)
                    }
                    maxLength={250}
                    placeholder={`Describe this ${form.name || "product"} image`}
                  />
                  <small>
                    Describe what is visible in the image. Keep it natural and specific.
                  </small>
                </label>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="admin-product-form-footer">
        <p>Changes are saved to this product.</p>
        <button className="button primary" type="submit" disabled={loading}>
          {loading ? "Saving changes..." : "Save product and SEO"}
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
