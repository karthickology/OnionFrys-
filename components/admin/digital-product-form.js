
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const initialValues = {
  title: "",
  slug: "",
  product_type: "digital",
  subtitle: "",
  summary: "",
  description: "",
  price: "0",
  compare_at_price: "",
  currency: "AED",
  licence: "",
  seller_name: "",
  seller_url: "",
  affiliate_url: "",
  features: "",
  requirements: "",
  faqs: "",
  status: "draft",
};

export default function DigitalProductForm({ product = null }) {
  const router = useRouter();

  const [values, setValues] = useState(() => {
    if (!product) return initialValues;

    return {
      ...initialValues,
      ...product,
      price: String(product.price ?? 0),
      compare_at_price: product.compare_at_price
        ? String(product.compare_at_price)
        : "",
      features: (product.features || []).join("\n"),
      requirements: (product.requirements || []).join("\n"),
      faqs: (product.faqs || [])
        .map((faq) => `${faq.question}\n${faq.answer}`)
        .join("\n---\n"),
    };
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  function update(field, value) {
    setValues((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function makeFaqs(value) {
    return value
      .split("\n---\n")
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const [question, ...answer] = item.split("\n");

        return {
          question: question?.trim() || "",
          answer: answer.join("\n").trim(),
        };
      })
      .filter((faq) => faq.question && faq.answer);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    const payload = {
      ...values,
      price: Number(values.price),
      compare_at_price: values.compare_at_price
        ? Number(values.compare_at_price)
        : null,
      features: values.features
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean),
      requirements: values.requirements
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean),
      faqs: makeFaqs(values.faqs),
    };

    try {
      const response = await fetch("/api/admin/digital-products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to create product.");
      }

      router.push("/admin/digital-products");
      router.refresh();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  function generateSlug(value) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  return (
    <form className="digital-admin-form" onSubmit={handleSubmit}>
      <div className="digital-admin-form-heading">
        <div>
          <h2>Product information</h2>
          <p>Enter the details customers will see.</p>
        </div>
      </div>

      <label>
        Product title *
        <input
          required
          value={values.title}
          onChange={(event) => {
            const title = event.target.value;
            update("title", title);

            if (!product) {
              update("slug", generateSlug(title));
            }
          }}
        />
      </label>

      <label>
        URL slug *
        <input
          required
          value={values.slug}
          onChange={(event) => update("slug", generateSlug(event.target.value))}
        />
      </label>

      <label>
        Product type
        <select
          value={values.product_type}
          onChange={(event) => update("product_type", event.target.value)}
        >
          <option value="digital">Digital product</option>
          <option value="external">External / Affiliate product</option>
        </select>
      </label>

      <label>
        Subtitle
        <input
          value={values.subtitle || ""}
          onChange={(event) => update("subtitle", event.target.value)}
        />
      </label>

      <label>
        Short summary
        <textarea
          rows={3}
          value={values.summary || ""}
          onChange={(event) => update("summary", event.target.value)}
        />
      </label>

      <label>
        Full description
        <textarea
          rows={7}
          value={values.description || ""}
          onChange={(event) => update("description", event.target.value)}
        />
      </label>

      <div className="digital-admin-form-row">
        <label>
          Price
          <input
            type="number"
            min="0"
            step="0.01"
            value={values.price}
            onChange={(event) => update("price", event.target.value)}
          />
        </label>

        <label>
          Compare-at price
          <input
            type="number"
            min="0"
            step="0.01"
            value={values.compare_at_price}
            onChange={(event) => update("compare_at_price", event.target.value)}
          />
        </label>

        <label>
          Currency
          <select
            value={values.currency}
            onChange={(event) => update("currency", event.target.value)}
          >
            <option value="AED">AED</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
          </select>
        </label>
      </div>

      <label>
        Licence information
        <input
          placeholder="Example: Personal use licence"
          value={values.licence || ""}
          onChange={(event) => update("licence", event.target.value)}
        />
      </label>

      {values.product_type === "external" && (
        <>
          <div className="digital-admin-form-heading">
            <div>
              <h2>Seller information</h2>
              <p>Visitors will be redirected to this seller.</p>
            </div>
          </div>

          <label>
            Seller name
            <input
              value={values.seller_name || ""}
              onChange={(event) => update("seller_name", event.target.value)}
            />
          </label>

          <label>
            Seller website URL
            <input
              type="url"
              placeholder="https://example.com/product"
              value={values.seller_url || ""}
              onChange={(event) => update("seller_url", event.target.value)}
            />
          </label>

          <label>
            Affiliate tracking URL
            <input
              type="url"
              placeholder="https://example.com/?ref=your-code"
              value={values.affiliate_url || ""}
              onChange={(event) => update("affiliate_url", event.target.value)}
            />
          </label>
        </>
      )}

      <div className="digital-admin-form-heading">
        <div>
          <h2>Product content</h2>
          <p>Enter one feature or requirement per line.</p>
        </div>
      </div>

      <label>
        Features
        <textarea
          rows={5}
          value={values.features || ""}
          onChange={(event) => update("features", event.target.value)}
          placeholder={"Feature one\nFeature two\nFeature three"}
        />
      </label>

      <label>
        Requirements
        <textarea
          rows={4}
          value={values.requirements || ""}
          onChange={(event) => update("requirements", event.target.value)}
          placeholder={"Compatible with Windows\nPDF reader required"}
        />
      </label>

      <label>
        FAQs
        <textarea
          rows={7}
          value={values.faqs || ""}
          onChange={(event) => update("faqs", event.target.value)}
          placeholder={"Question one?\nAnswer one.\n---\nQuestion two?\nAnswer two."}
        />
      </label>

      <label>
        Publishing status
        <select
          value={values.status}
          onChange={(event) => update("status", event.target.value)}
        >
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </label>

      {message && (
        <p className="digital-admin-error" role="alert">
          {message}
        </p>
      )}

      <div className="digital-admin-form-actions">
        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Create product"}
        </button>
      </div>
    </form>
  );
}
