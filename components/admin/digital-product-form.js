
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
      slug: slugManuallyChanged
        ? previous.slug
        : makeSlug(value),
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
        form.compare_at_price === ""
          ? null
          : Number(form.compare_at_price),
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
      <div className="digital-form-section">
        <h2>Basic information</h2>

        <label>
          Product title
          <input
            required
            value={form.title}
            onChange={(event) => handleTitleChange(event.target.value)}
          />
        </label>

        <label>
          URL slug
          <input
            required
            value={form.slug}
            onChange={(event) => {
              setSlugManuallyChanged(true);
              updateField("slug", makeSlug(event.target.value));
            }}
          />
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

        <label>
          Subtitle
          <input
            value={form.subtitle}
            onChange={(event) =>
              updateField("subtitle", event.target.value)
            }
          />
        </label>

        <label>
          Short summary
          <textarea
            rows={3}
            value={form.summary}
            onChange={(event) =>
              updateField("summary", event.target.value)
            }
          />
        </label>

        <label>
          Full description
          <textarea
            rows={8}
            value={form.description}
            onChange={(event) =>
              updateField("description", event.target.value)
            }
          />
        </label>
      </div>

      <div className="digital-form-section">
        <h2>Pricing</h2>

        <label>
          Price
          <input
            type="number"
            min="0"
            step="0.01"
            required
            value={form.price}
            onChange={(event) =>
              updateField("price", event.target.value)
            }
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

        <label>
          Licence information
          <input
            value={form.licence}
            onChange={(event) =>
              updateField("licence", event.target.value)
            }
            placeholder="Example: Personal use"
          />
        </label>
      </div>

      {form.product_type === "external" && (
        <div className="digital-form-section">
          <h2>External seller details</h2>

          <label>
            Seller name
            <input
              value={form.seller_name}
              onChange={(event) =>
                updateField("seller_name", event.target.value)
              }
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
            />
          </label>
        </div>
      )}

      <div className="digital-form-section">
        <h2>Product content</h2>

        <label>
          Features
          <textarea
            rows={5}
            value={form.features}
            onChange={(event) =>
              updateField("features", event.target.value)
            }
            placeholder={"One feature per line"}
          />
        </label>

        <label>
          Requirements
          <textarea
            rows={4}
            value={form.requirements}
            onChange={(event) =>
              updateField("requirements", event.target.value)
            }
            placeholder={"One requirement per line"}
          />
        </label>

        <label>
          FAQs
          <textarea
            rows={8}
            value={form.faqs}
            onChange={(event) =>
              updateField("faqs", event.target.value)
            }
            placeholder={"Question on first line\nAnswer on next line\n---\nNext question\nNext answer"}
          />
        </label>
      </div>

      <div className="digital-form-section">
        <h2>Publishing</h2>

        <label>
          Status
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
        </label>
      </div>

      {message && (
        <p role="status" className="digital-form-message">
          {message}
        </p>
      )}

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
    </form>
  );
}

