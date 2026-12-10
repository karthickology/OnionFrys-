"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createProduct } from "@/app/admin/actions";
import { createClient } from "@/lib/supabase/client";

export default function AdminProductForm() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [images, setImages] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [imageAltTexts, setImageAltTexts] = useState([]);

  useEffect(() => {
    const urls = images.map((file) => URL.createObjectURL(file));
    setPreviews(urls);

    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [images]);

  function handleImageChange(event) {
    const selected = Array.from(event.target.files || []);
    const valid = selected.filter(
      (file) =>
        file.type.startsWith("image/") &&
        file.size <= 5 * 1024 * 1024
    );

    if (valid.length !== selected.length) {
      setMessage("Only image files up to 5 MB each are allowed.");
    } else {
      setMessage("");
    }

    setImages((current) => [...current, ...valid]);
    setImageAltTexts((current) => [
      ...current,
      ...valid.map(() => ""),
    ]);

    event.target.value = "";
  }

  function removeImage(index) {
    setImages((current) => current.filter((_, i) => i !== index));
    setImageAltTexts((current) =>
      current.filter((_, i) => i !== index)
    );
  }

  function updateImageAlt(index, value) {
    setImageAltTexts((current) =>
      current.map((alt, i) => (i === index ? value : alt))
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const form = event.currentTarget;
    const supabase = createClient();
    let uploadedPaths = [];

    if (!supabase) {
      setMessage("Supabase is not configured.");
      setLoading(false);
      return;
    }

    try {
      for (const file of images) {
        const safeName = file.name
          .toLowerCase()
          .replace(/[^a-z0-9.-]/g, "-");

        const path = `products/${crypto.randomUUID()}-${safeName}`;

        const { error } = await supabase.storage
          .from("product-images")
          .upload(path, file, {
            cacheControl: "3600",
            upsert: false,
          });

        if (error) throw new Error(error.message);

        uploadedPaths.push(path);
      }

      const result = await createProduct({
        name: form.elements.namedItem("name").value,
        slug: form.elements.namedItem("slug").value,
        description: form.elements.namedItem("description").value,
        seo_title: form.elements.namedItem("seo_title").value,
        seo_description: form.elements.namedItem("seo_description").value,
        price: form.elements.namedItem("price").value,
        compare_at_price: form.elements.namedItem("compare_at_price").value,
        currency: form.elements.namedItem("currency").value,
        status: form.elements.namedItem("status").value,
        is_featured: form.elements.namedItem("is_featured").checked,
        stock_quantity: form.elements.namedItem("stock_quantity").value,
        image_paths: uploadedPaths,
        image_alt_texts: imageAltTexts,
      });

      if (!result.success) {
        if (uploadedPaths.length) {
          await supabase.storage
            .from("product-images")
            .remove(uploadedPaths);
        }

        setMessage(result.message);
        return;
      }

      setMessage("Product created successfully.");
      router.push("/admin/products");
      router.refresh();
    } catch (error) {
      if (uploadedPaths.length) {
        await supabase.storage
          .from("product-images")
          .remove(uploadedPaths);
      }

      setMessage(
        error.message || "Unable to create product. Please try again."
      );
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
            <h2>SEO settings</h2>
            <p>Control how this product can appear in search results.</p>
          </div>
        </div>

        <div className="admin-product-form-fields">
          <label className="admin-product-field admin-product-field-full">
            <span>SEO title</span>
            <input
              name="seo_title"
              maxLength={70}
              placeholder="Everyday Essential Tee | OnionFrys"
            />
            <small>
              Recommended: around 50–60 characters. Leave blank to use the
              product name.
            </small>
          </label>

          <label className="admin-product-field admin-product-field-full">
            <span>Meta description</span>
            <textarea
              name="seo_description"
              rows={3}
              maxLength={160}
              placeholder="Write a clear summary of this product for search results."
            />
            <small>
              Recommended: around 150–160 characters. Leave blank to use the
              product description.
            </small>
          </label>
        </div>
      </section>

      <section className="admin-product-form-section">
        <div className="admin-product-form-section-heading">
          <span className="admin-product-section-number">03</span>
          <div>
            <h2>Product images</h2>
            <p>Upload images and describe each image for accessibility and SEO.</p>
          </div>
        </div>

        <div className="admin-product-form-fields">
          <label className="admin-product-field admin-product-field-full">
            <span>Choose images</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageChange}
            />
            <small>Maximum 5 MB per image.</small>
          </label>

          {previews.length > 0 && (
            <div className="admin-product-field-full">
              <div style={{ display: "grid", gap: 16 }}>
                {previews.map((src, index) => (
                  <div
                    key={`${src}-${index}`}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 14,
                      flexWrap: "wrap",
                    }}
                  >
                    <img
                      src={src}
                      alt={`Product preview ${index + 1}`}
                      style={{
                        width: 110,
                        height: 110,
                        objectFit: "cover",
                        borderRadius: 8,
                      }}
                    />

                    <div style={{ flex: 1, minWidth: 200 }}>
                      <label className="admin-product-field">
                        <span>Image {index + 1} alt text</span>
                        <input
                          value={imageAltTexts[index] || ""}
                          onChange={(event) =>
                            updateImageAlt(index, event.target.value)
                          }
                          placeholder="Describe what this image shows"
                          maxLength={250}
                        />
                        <small>
                          Describe the image naturally. Avoid keyword stuffing.
                        </small>
                      </label>

                      <button
                        type="button"
                        className="button"
                        onClick={() => removeImage(index)}
                        style={{ marginTop: 6 }}
                      >
                        Remove image
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="admin-product-form-section">
        <div className="admin-product-form-section-heading">
          <span className="admin-product-section-number">04</span>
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
          <span className="admin-product-section-number">05</span>
          <div>
            <h2>Inventory</h2>
            <p>Set the starting stock quantity for this product.</p>
          </div>
        </div>

        <div className="admin-product-form-fields">
          <label className="admin-product-field">
            <span>Initial stock quantity</span>
            <input
              name="stock_quantity"
              type="number"
              min="0"
              step="1"
              defaultValue="0"
              required
            />
            <small>Enter the number of units currently available.</small>
          </label>
        </div>
      </section>

      <section className="admin-product-form-section">
        <div className="admin-product-form-section-heading">
          <span className="admin-product-section-number">06</span>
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
        <button className="button primary" type="submit" disabled={loading}>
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
