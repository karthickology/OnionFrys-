
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

function makeSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function arrayToText(value) {
  return Array.isArray(value) ? value.join("\n") : "";
}

function faqsToText(value) {
  if (!Array.isArray(value)) return "";

  return value
    .map((faq) => `${faq.question || ""}\n${faq.answer || ""}`)
    .join("\n---\n");
}

function textToFaqs(value) {
  return value
    .split(/\n---\n/)
    .map((block) => {
      const lines = block.trim().split("\n");

      return {
        question: lines[0] || "",
        answer: lines.slice(1).join("\n").trim(),
      };
    })
    .filter((faq) => faq.question && faq.answer);
}

export default function DigitalProductForm({ product = null }) {
  const router = useRouter();
  const editing = Boolean(product);

  const [form, setForm] = useState({
    title: product?.title || "",
    slug: product?.slug || "",
    product_type: product?.product_type || "digital",
    subtitle: product?.subtitle || "",
    summary: product?.summary || "",
    description: product?.description || "",
    price: product?.price ?? "",
    compare_at_price: product?.compare_at_price ?? "",
    currency: product?.currency || "AED",
    licence: product?.licence || "",
    seller_name: product?.seller_name || "",
    seller_url: product?.seller_url || "",
    affiliate_url: product?.affiliate_url || "",
    features: arrayToText(product?.features),
    requirements: arrayToText(product?.requirements),
    faqs: faqsToText(product?.faqs),
    status: product?.status || "draft",
  });

  const [slugManuallyChanged, setSlugManuallyChanged] = useState(editing);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  function updateField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleTitleChange(value) {
    setForm((previous) => ({
      ...previous,
      title: value,
      slug: slugManuallyChanged ? previous.slug : makeSlug(value),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setLoading(true);
    setMessage("");

    const payload = {
      ...form,
      id: product?.id,
      price: Number(form.price),
      compare_at_price:
        form.compare_at_price === "" ? null : Number(form.compare_at_price),
      features: form.features
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean),
      requirements: form.requirements
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean),
      faqs: textToFaqs(form.faqs),
    };

    try {
      const response = await fetch("/api/admin/digital-products", {
        method: editing ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to save product.");
      }

      setMessage(
        editing
          ? "Product updated successfully."
          : "Product created successfully."
      );

      router.refresh();

      if (!editing) {
        router.push("/admin/digital-products");
      }
    } catch (error) {
      setMessage(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="digital-product-form" onSubmit={handleSubmit}>
      <div className="digital-product-form-layout">
        <div className="digital-product-form-main">
          <section className="digital-form-section">
            <div className="digital-form-section-heading">
              <div>
                <span className="digital-form-step">01</span>
                <h2>Basic information</h2>
              </div>
              <p>Give your product a clear name and description.</p>
            </div>

            <div className="digital-form-fields">
              <label className="digital-field-full">
                Product title <span className="digital-required">*</span>
                <input
                  required
                  value={form.title}
                  onChange={(event) => handleTitleChange(event.target.value)}
                  placeholder="e.g. Complete Brand Strategy Kit"
                />
              </label>

              <label>
                URL slug <span className="digital-required">*</span>
                <input
                  required
                  value={form.slug}
                  onChange={(event) => {
                    setSlugManuallyChanged(true);
                    updateField("slug", makeSlug(event.target.value));
                  }}
                  placeholder="complete-brand-strategy-kit"
                />
                <small>Used in the product page URL.</small>
              </label>

              <label>
                Product type
                <select
                  value={form.product_type}
                  onChange={(event) =>
                    updateField("product_type", event.target.value)
                  }
                >
                  <option value="digital">Digital product</option>
                  <option value="external">External product</option>
                </select>
              </label>

              <label className="digital-field-full">
                Subtitle
                <input
                  value={form.subtitle}
                  onChange={(event) =>
                    updateField("subtitle", event.target.value)
                  }
                  placeholder="A short line that explains the product"
                />
              </label>

              <label className="digital-field-full">
                Short summary
                <textarea
                  rows={3}
                  value={form.summary}
                  onChange={(event) =>
                    updateField("summary", event.target.value)
                  }
                  placeholder="Briefly explain what customers get."
                />
                <small>Keep this concise. It can appear in product listings.</small>
              </label>

              <label className="digital-field-full">
                Full description
                <textarea
                  rows={7}
                  value={form.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  placeholder="Describe the product, its value and what is included."
                />
              </label>
            </div>
          </section>

          <section className="digital-form-section">
            <div className="digital-form-section-heading">
              <div>
                <span className="digital-form-step">02</span>
                <h2>Pricing</h2>
              </div>
              <p>Set the selling price and licence information.</p>
            </div>

            <div className="digital-form-fields digital-pricing-fields">
              <label>
                Price <span className="digital-required">*</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.price}
                  onChange={(event) =>
                    updateField("price", event.target.value)
                  }
                  placeholder="0.00"
                />
              </label>

              <label>
                Compare-at price
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.compare_at_price}
                  onChange={(event) =>
                    updateField("compare_at_price", event.target.value)
                  }
                  placeholder="Optional"
                />
              </label>

              <label>
                Currency
                <select
                  value={form.currency}
                  onChange={(event) =>
                    updateField("currency", event.target.value)
                  }
                >
                  <option value="AED">AED</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </label>

              <label className="digital-field-full">
                Licence information
                <input
                  value={form.licence}
                  onChange={(event) =>
                    updateField("licence", event.target.value)
                  }
                  placeholder="e.g. Personal use, Commercial use"
                />
              </label>
            </div>
          </section>

          <section className="digital-form-section">
            <div className="digital-form-section-heading">
              <div>
                <span className="digital-form-step">03</span>
                <h2>Product content</h2>
              </div>
              <p>Tell customers what is included and what they need.</p>
            </div>

            <div className="digital-form-fields">
              <label>
                Features
                <textarea
                  rows={5}
                  value={form.features}
                  onChange={(event) =>
                    updateField("features", event.target.value)
                  }
                  placeholder={"Editable templates\nInstant access\nStep-by-step guide"}
                />
                <small>Enter one feature per line.</small>
              </label>

              <label>
                Requirements
                <textarea
                  rows={5}
                  value={form.requirements}
                  onChange={(event) =>
                    updateField("requirements", event.target.value)
                  }
                  placeholder={"PDF reader\nInternet connection"}
                />
                <small>Enter one requirement per line.</small>
              </label>

              <label className="digital-field-full">
                Frequently asked questions
                <textarea
                  rows={7}
                  value={form.faqs}
                  onChange={(event) =>
                    updateField("faqs", event.target.value)
                  }
                  placeholder={
                    "How do I access the product?\nYou will receive access after purchase.\n---\nCan I use it commercially?\nCheck the licence information."
                  }
                />
                <small>
                  For each FAQ, put the question on the first line and answer
                  below it. Separate FAQs with --- on its own line.
                </small>
              </label>
            </div>
          </section>
        </div>

        <aside className="digital-product-form-sidebar">
          <section className="digital-form-section digital-form-side-card">
            <div className="digital-form-section-heading">
              <div>
                <span className="digital-form-step">04</span>
                <h2>Publishing</h2>
              </div>
            </div>

            <label>
              Product status
              <select
                value={form.status}
                onChange={(event) =>
                  updateField("status", event.target.value)
                }
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
              <small>
                Draft products are not publicly published.
              </small>
            </label>
          </section>

          {form.product_type === "external" && (
            <section className="digital-form-section digital-form-side-card">
              <div className="digital-form-section-heading">
                <div>
                  <span className="digital-form-step">05</span>
                  <h2>Seller details</h2>
                </div>
                <p>Connect the product to its external seller.</p>
              </div>

              <div className="digital-form-fields digital-form-single-column">
                <label>
                  Seller name
                  <input
                    value={form.seller_name}
                    onChange={(event) =>
                      updateField("seller_name", event.target.value)
                    }
                    placeholder="Seller or brand name"
                  />
                </label>

                <label>
                  Seller URL
                  <input
                    type="url"
                    value={form.seller_url}
                    onChange={(event) =>
                      updateField("seller_url", event.target.value)
                    }
                    placeholder="https://example.com"
                  />
                </label>

                <label>
                  Affiliate tracking URL
                  <input
                    type="url"
                    value={form.affiliate_url}
                    onChange={(event) =>
                      updateField("affiliate_url", event.target.value)
                    }
                    placeholder="https://example.com/?ref=..."
                  />
                  <small>
                    Use this if you have an affiliate tracking link.
                  </small>
                </label>
              </div>
            </section>
          )}

          <div className="digital-form-sidebar-note">
            <strong>Before publishing</strong>
            <p>
              Review the product title, description, pricing and status before
              making it available to customers.
            </p>
          </div>
        </aside>
      </div>

      {message && (
        <p role="status" className="digital-form-message">
          {message}
        </p>
      )}

      <div className="digital-product-form-footer">
        <p>
          {editing
            ? "Save your changes when you're ready."
            : "Review your product details before creating it."}
        </p>

        <button
          type="submit"
          disabled={loading}
          className="digital-admin-primary-button"
        >
          {loading
            ? "Saving..."
            : editing
              ? "Save changes"
              : "Create product"}
        </button>
      </div>
    </form>
  );
}
