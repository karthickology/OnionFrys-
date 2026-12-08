
"use client";

import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { saveDigitalHomepageSection } from "@/app/admin/digital-homepage/actions";

const DEFAULT_SECTIONS = [
  {
    section_key: "made_for_your_space",
    heading: "Made for Your Space",
    eyebrow: "CURATED FOR YOU",
    description: "Digital finds designed to fit your everyday space.",
    button_text: "Explore collection",
    button_url: "/digital/products",
    cover_image_url: "",
    product_ids: [],
    is_visible: true,
    sort_order: 1,
  },
  {
    section_key: "details_matter",
    heading: "Details Matter",
    eyebrow: "THE LITTLE THINGS",
    description: "Thoughtful digital resources, down to every detail.",
    button_text: "Discover more",
    button_url: "/digital/products",
    cover_image_url: "",
    product_ids: [],
    is_visible: true,
    sort_order: 2,
  },
];

export default function DigitalHomepageManager({
  products = [],
  initialSections = [],
}) {
  const [sections, setSections] = useState(() =>
    DEFAULT_SECTIONS.map((defaults) => {
      const saved = initialSections.find(
        (item) => item.section_key === defaults.section_key
      );

      return saved
        ? { ...defaults, ...saved, product_ids: saved.product_ids || [] }
        : defaults;
    })
  );

  const [choices, setChoices] = useState({});
  const [messages, setMessages] = useState({});
  const [uploading, setUploading] = useState({});
  const [isPending, startTransition] = useTransition();

  function updateSection(index, field, value) {
    setSections((current) =>
      current.map((section, i) =>
        i === index ? { ...section, [field]: value } : section
      )
    );
  }

  function addProduct(index) {
    const productId = choices[index];

    if (!productId) return;

    const section = sections[index];

    if (section.product_ids.includes(productId)) return;

    updateSection(index, "product_ids", [
      ...section.product_ids,
      productId,
    ]);

    setChoices((current) => ({ ...current, [index]: "" }));
  }

  function removeProduct(index, productId) {
    updateSection(
      index,
      "product_ids",
      sections[index].product_ids.filter((id) => id !== productId)
    );
  }

  function moveProduct(index, productIndex, direction) {
    const ids = [...sections[index].product_ids];
    const nextIndex = productIndex + direction;

    if (nextIndex < 0 || nextIndex >= ids.length) return;

    [ids[productIndex], ids[nextIndex]] = [
      ids[nextIndex],
      ids[productIndex],
    ];

    updateSection(index, "product_ids", ids);
  }

  function moveSection(index, direction) {
    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= sections.length) return;

    const updated = [...sections];
    [updated[index], updated[nextIndex]] = [
      updated[nextIndex],
      updated[index],
    ];

    setSections(
      updated.map((section, i) => ({
        ...section,
        sort_order: i + 1,
      }))
    );
  }

  async function uploadCover(index, file) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessages((current) => ({
        ...current,
        [index]: "Please select an image file.",
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessages((current) => ({
        ...current,
        [index]: "Image must be smaller than 5 MB.",
      }));
      return;
    }

    setUploading((current) => ({ ...current, [index]: true }));
    setMessages((current) => ({ ...current, [index]: "" }));

    try {
      const supabase = createClient();

      if (!supabase) {
        throw new Error("Supabase connection is unavailable.");
      }

      const extension =
        file.name.split(".").pop()?.toLowerCase() || "jpg";

      const filePath = `digital-home-sections/${crypto.randomUUID()}.${extension}`;

      const { error } = await supabase.storage
        .from("product-images")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (error) throw error;

      const { data } = supabase.storage
        .from("product-images")
        .getPublicUrl(filePath);

      updateSection(index, "cover_image_url", data.publicUrl);

      setMessages((current) => ({
        ...current,
        [index]: "Cover image uploaded.",
      }));
    } catch (error) {
      setMessages((current) => ({
        ...current,
        [index]: error.message || "Image upload failed.",
      }));
    } finally {
      setUploading((current) => ({ ...current, [index]: false }));
    }
  }

  function saveSection(index) {
    setMessages((current) => ({ ...current, [index]: "" }));

    startTransition(async () => {
      const result = await saveDigitalHomepageSection(sections[index]);

      setMessages((current) => ({
        ...current,
        [index]: result.message,
      }));
    });
  }

  const productById = new Map(
    products.map((product) => [product.id, product])
  );

  return (
    <main className="digital-admin-page">
      <header className="digital-admin-page-header">
        <div>
          <span> DIGITAL COMMERCE / STOREFRONT </span>
          <h1>Digital Homepage Manager</h1>
          <p>
            Manage the content and products displayed in your digital
            storefront.
          </p>
        </div>
      </header>

      {sections.map((section, index) => {
        const selectedProducts = section.product_ids
          .map((id) => productById.get(id))
          .filter(Boolean);

        const availableProducts = products.filter(
          (product) => !section.product_ids.includes(product.id)
        );

        return (
          <section
            key={section.section_key}
            className="digital-form-section"
            style={{ marginBottom: "24px" }}
          >
            <div className="digital-form-section-heading">
              <div>
                <span className="digital-form-step">
                  0{index + 1}
                </span>
                <h2>{section.heading}</h2>
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => moveSection(index, -1)}
                  disabled={index === 0}
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(index, 1)}
                  disabled={index === sections.length - 1}
                >
                  ↓
                </button>
              </div>
            </div>

            <div className="digital-form-fields">
              <label>
                Section heading
                <input
                  value={section.heading}
                  onChange={(e) =>
                    updateSection(index, "heading", e.target.value)
                  }
                />
              </label>

              <label>
                Eyebrow label
                <input
                  value={section.eyebrow}
                  onChange={(e) =>
                    updateSection(index, "eyebrow", e.target.value)
                  }
                />
              </label>

              <label className="digital-field-full">
                Description
                <textarea
                  rows={3}
                  value={section.description}
                  onChange={(e) =>
                    updateSection(index, "description", e.target.value)
                  }
                />
              </label>

              <label>
                Button text
                <input
                  value={section.button_text}
                  onChange={(e) =>
                    updateSection(index, "button_text", e.target.value)
                  }
                />
              </label>

              <label>
                Button destination
                <input
                  value={section.button_url}
                  onChange={(e) =>
                    updateSection(index, "button_url", e.target.value)
                  }
                  placeholder="/digital/products"
                />
              </label>

              <label className="digital-field-full">
                Section cover image
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading[index]}
                  onChange={(e) => {
                    uploadCover(index, e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <small>Maximum 5 MB. Stored in product-images.</small>
              </label>

              {section.cover_image_url && (
                <div className="digital-field-full">
                  <img
                    src={section.cover_image_url}
                    alt={`${section.heading} cover`}
                    style={{
                      width: "220px",
                      height: "140px",
                      objectFit: "cover",
                      borderRadius: "8px",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateSection(index, "cover_image_url", "")
                    }
                    style={{ display: "block", marginTop: "8px" }}
                  >
                    Remove cover image
                  </button>
                </div>
              )}

              <label>
                Display order
                <input
                  type="number"
                  min="1"
                  value={section.sort_order}
                  onChange={(e) =>
                    updateSection(
                      index,
                      "sort_order",
                      Number(e.target.value)
                    )
                  }
                />
              </label>

              <label>
                Section visibility
                <select
                  value={String(section.is_visible)}
                  onChange={(e) =>
                    updateSection(
                      index,
                      "is_visible",
                      e.target.value === "true"
                    )
                  }
                >
                  <option value="true">Visible</option>
                  <option value="false">Hidden</option>
                </select>
              </label>
            </div>

            <div style={{ marginTop: "24px" }}>
              <h3>Selected digital products</h3>

              {selectedProducts.length === 0 ? (
                <p>No products selected. Only selected products will appear.</p>
              ) : (
                <div style={{ display: "grid", gap: "10px", marginTop: "12px" }}>
                  {selectedProducts.map((product) => {
                    const productIndex = section.product_ids.indexOf(
                      product.id
                    );

                    return (
                      <div
                        key={product.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                          border: "1px solid #e5e5e5",
                          borderRadius: "8px",
                          padding: "10px",
                        }}
                      >
                        {product.cover_image_url && (
                          <img
                            src={product.cover_image_url}
                            alt={product.title}
                            style={{
                              width: "54px",
                              height: "54px",
                              objectFit: "cover",
                              borderRadius: "6px",
                            }}
                          />
                        )}

                        <strong style={{ flex: 1 }}>
                          {product.title}
                        </strong>

                        <button
                          type="button"
                          disabled={productIndex === 0}
                          onClick={() =>
                            moveProduct(index, productIndex, -1)
                          }
                        >
                          ↑
                        </button>

                        <button
                          type="button"
                          disabled={
                            productIndex ===
                            section.product_ids.length - 1
                          }
                          onClick={() =>
                            moveProduct(index, productIndex, 1)
                          }
                        >
                          ↓
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            removeProduct(index, product.id)
                          }
                        >
                          Remove
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  marginTop: "14px",
                  flexWrap: "wrap",
                }}
              >
                <select
                  value={choices[index] || ""}
                  onChange={(e) =>
                    setChoices((current) => ({
                      ...current,
                      [index]: e.target.value,
                    }))
                  }
                  style={{
                    minHeight: "42px",
                    flex: 1,
                    minWidth: "200px",
                  }}
                >
                  <option value="">Choose a published product</option>
                  {availableProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.title}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  disabled={!choices[index]}
                  onClick={() => addProduct(index)}
                >
                  + Add product
                </button>
              </div>
            </div>

            {messages[index] && (
              <p role="status" className="digital-form-message">
                {messages[index]}
              </p>
            )}

            <div style={{ marginTop: "20px" }}>
              <button
                type="button"
                className="digital-admin-primary-button"
                disabled={isPending || uploading[index]}
                onClick={() => saveSection(index)}
              >
                {isPending ? "Saving..." : "Save this section"}
              </button>
            </div>
          </section>
        );
      })}
    </main>
  );
}
