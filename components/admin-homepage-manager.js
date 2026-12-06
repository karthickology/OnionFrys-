
"use client";

import { useState, useTransition } from "react";
import { saveHomepageSections } from "@/app/admin/homepage/actions";

const SECTIONS = [
  {
    key: "featured_finds",
    title: "Featured Finds",
    description: "The main featured product.",
    limit: 1,
  },
  {
    key: "explore_collection",
    title: "Explore the Collection",
    description: "Three products visitors can explore.",
    limit: 3,
  },
  {
    key: "best_of_onionfrys",
    title: "Best of OnionFrys",
    description: "Your selected products in this section.",
    limit: 6,
  },
  {
    key: "made_for_your_space",
    title: "Made for Your Space",
    description: "The featured product for this section.",
    limit: 1,
  },
  {
    key: "new_at_onionfrys",
    title: "New at OnionFrys",
    description: "Choose up to two products to showcase.",
    limit: 2,
  },
  {
    key: "details_matter",
    title: "The Details Matter",
    description: "Choose the product shown in this feature.",
    limit: 1,
  },
];

export default function AdminHomepageManager({
  products = [],
  initialSelections = {},
}) {
  const [selections, setSelections] = useState(initialSelections);
  const [choices, setChoices] = useState({});
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [isPending, startTransition] = useTransition();

  function addProduct(sectionKey, limit) {
    const productId = choices[sectionKey];

    if (!productId) return;

    setSelections((current) => {
      const existing = current[sectionKey] || [];

      if (existing.includes(productId) || existing.length >= limit) {
        return current;
      }

      return {
        ...current,
        [sectionKey]: [...existing, productId],
      };
    });

    setChoices((current) => ({ ...current, [sectionKey]: "" }));
    setMessage("");
  }

  function removeProduct(sectionKey, productId) {
    setSelections((current) => ({
      ...current,
      [sectionKey]: (current[sectionKey] || []).filter(
        (id) => id !== productId
      ),
    }));
    setMessage("");
  }

  function moveProduct(sectionKey, index, direction) {
    setSelections((current) => {
      const items = [...(current[sectionKey] || [])];
      const nextIndex = index + direction;

      if (nextIndex < 0 || nextIndex >= items.length) return current;

      [items[index], items[nextIndex]] = [
        items[nextIndex],
        items[index],
      ];

      return { ...current, [sectionKey]: items };
    });

    setMessage("");
  }

  function handleSave() {
    setMessage("");

    startTransition(async () => {
      const result = await saveHomepageSections(selections);

      setMessage(result.message);
      setMessageType(result.success ? "success" : "error");
    });
  }

  const productById = new Map(
    products.map((product) => [product.id, product])
  );

  return (
    <main className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">
            Growth / Storefront
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-gray-900">
            Homepage Manager
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            Choose which products appear in each homepage section.
            Your changes appear on the storefront after saving.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={isPending || products.length === 0}
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-gray-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Saving..." : "Save homepage"}
        </button>
      </div>

      {message && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm ${
            messageType === "success"
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message}
        </div>
      )}

      {products.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
          <h2 className="font-semibold text-gray-900">
            No published products found
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Publish products before adding them to your homepage.
          </p>
        </div>
      ) : (
        <div className="grid gap-5">
          {SECTIONS.map((section) => {
            const selectedIds = selections[section.key] || [];
            const selectedProducts = selectedIds
              .map((id) => productById.get(id))
              .filter(Boolean);

            const availableProducts = products.filter(
              (product) => !selectedIds.includes(product.id)
            );

            const full = selectedIds.length >= section.limit;

            return (
              <section
                key={section.key}
                className="overflow-hidden rounded-xl border border-gray-200 bg-white"
              >
                <div className="flex flex-col justify-between gap-2 border-b border-gray-100 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
                  <div>
                    <h2 className="font-semibold text-gray-900">
                      {section.title}
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      {section.description}
                    </p>
                  </div>

                  <span className="w-fit rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                    {selectedIds.length} / {section.limit} selected
                  </span>
                </div>

                <div className="space-y-4 p-5 sm:p-6">
                  {selectedProducts.length > 0 ? (
                    <div className="space-y-3">
                      {selectedProducts.map((product, index) => (
                        <div
                          key={product.id}
                          className="flex min-w-0 items-center gap-3 rounded-lg border border-gray-200 p-3"
                        >
                          {product.image?.url ? (
                            <img
                              src={product.image.url}
                              alt={product.image.alt || product.name}
                              className="h-16 w-16 shrink-0 rounded-md bg-gray-100 object-cover"
                            />
                          ) : (
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md bg-gray-100 text-xs text-gray-400">
                              No image
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-gray-900">
                              {product.name}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              {product.currency || "AED"}{" "}
                              {Number(product.price).toFixed(2)}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                moveProduct(section.key, index, -1)
                              }
                              disabled={index === 0}
                              aria-label="Move product up"
                              className="h-9 w-9 rounded-md border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-30"
                            >
                              ↑
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                moveProduct(section.key, index, 1)
                              }
                              disabled={index === selectedProducts.length - 1}
                              aria-label="Move product down"
                              className="h-9 w-9 rounded-md border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-30"
                            >
                              ↓
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                removeProduct(section.key, product.id)
                              }
                              aria-label={`Remove ${product.name}`}
                              className="h-9 rounded-md border border-red-200 px-3 text-xs font-medium text-red-600 hover:bg-red-50"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-lg bg-gray-50 px-4 py-5 text-center text-sm text-gray-500">
                      No products selected.
                    </p>
                  )}

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <select
                      value={choices[section.key] || ""}
                      onChange={(event) =>
                        setChoices((current) => ({
                          ...current,
                          [section.key]: event.target.value,
                        }))
                      }
                      disabled={full || availableProducts.length === 0}
                      className="min-h-11 min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 outline-none focus:border-gray-900 disabled:bg-gray-50"
                    >
                      <option value="">
                        {full
                          ? "This section is full"
                          : "Choose a published product"}
                      </option>
                      {availableProducts.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        addProduct(section.key, section.limit)
                      }
                      disabled={
                        full ||
                        !choices[section.key] ||
                        availableProducts.length === 0
                      }
                      className="min-h-11 rounded-lg border border-gray-300 px-5 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      + Add product
                    </button>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      <div className="flex justify-end border-t border-gray-200 pt-5">
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending || products.length === 0}
          className="min-h-11 rounded-lg bg-gray-900 px-6 py-3 text-sm font-semibold text-white hover:bg-gray-700 disabled:opacity-50"
        >
          {isPending ? "Saving..." : "Save homepage"}
        </button>
      </div>
    </main>
  );
}
