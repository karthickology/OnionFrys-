"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  saveProductExperiment,
  deleteProductExperiment,
} from "@/app/admin/actions";

const inputStyle = {
  width: "100%",
  padding: "11px 12px",
  border: "1px solid #d9ded5",
  borderRadius: "8px",
  background: "#fff",
  color: "#20231f",
  font: "inherit",
};

const labelStyle = {
  display: "block",
  fontSize: "13px",
  fontWeight: 600,
  marginBottom: "7px",
};

const fieldStyle = {
  marginBottom: "18px",
};

function createVariant(key, isControl = false) {
  return {
    variant_key: key,
    variant_name: isControl ? "Control" : `Variant ${key}`,
    traffic_weight: 50,
    is_control: isControl,
    content: {
      description: "",
    },
    sort_order: key.charCodeAt(0) - 65,
  };
}

function createEmptyForm() {
  return {
    id: "",
    product_type: "physical",
    product_id: "",
    experiment_name: "",
    status: "draft",
    traffic_percentage: 100,
    variants: [
      createVariant("A", true),
      createVariant("B", false),
    ],
  };
}

export default function ProductExperimentManager({
  products = [],
  experiments = [],
}) {
  const router = useRouter();

  const [form, setForm] = useState(createEmptyForm);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);

  function updateForm(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function updateVariant(index, field, value) {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant, variantIndex) =>
        variantIndex === index
          ? { ...variant, [field]: value }
          : variant
      ),
    }));
  }

  function updateVariantDescription(index, value) {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant, variantIndex) =>
        variantIndex === index
          ? {
              ...variant,
              content: {
                ...variant.content,
                description: value,
              },
            }
          : variant
      ),
    }));
  }

  function selectControl(index) {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant, variantIndex) => ({
        ...variant,
        is_control: variantIndex === index,
      })),
    }));
  }

  function addVariant() {
    if (form.variants.length >= 26) return;

    const key = String.fromCharCode(65 + form.variants.length);

    setForm((current) => ({
      ...current,
      variants: [
        ...current.variants,
        createVariant(key, false),
      ],
    }));
  }

  function removeVariant(index) {
    if (form.variants.length <= 2) return;

    const remaining = form.variants.filter(
      (_, variantIndex) => variantIndex !== index
    );

    const hasControl = remaining.some(
      (variant) => variant.is_control
    );

    if (!hasControl) {
      remaining[0].is_control = true;
    }

    setForm((current) => ({
      ...current,
      variants: remaining.map((variant, variantIndex) => ({
        ...variant,
        sort_order: variantIndex,
      })),
    }));
  }

  function startNewExperiment() {
    setForm(createEmptyForm());
    setMessage("");
    setMessageError(false);
  }

  function editExperiment(experiment) {
    setForm({
      id: experiment.id,
      product_type: experiment.product_type,
      product_id: experiment.product_id,
      experiment_name: experiment.experiment_name,
      status: experiment.status,
      traffic_percentage: Number(experiment.traffic_percentage ?? 100),
      variants: (experiment.variants || []).map((variant) => ({
        ...variant,
        content: variant.content || { description: "" },
      })),
    });

    setMessage("");
    setMessageError(false);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function handleSave(event) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setMessage("");
    setMessageError(false);

    try {
      const result = await saveProductExperiment(form);

      if (!result.success) {
        setMessage(result.message || "Experiment could not be saved.");
        setMessageError(true);
        return;
      }

      setMessage(result.message || "Experiment saved successfully.");
      setMessageError(false);

      if (result.experiment?.id) {
        setForm((current) => ({
          ...current,
          id: result.experiment.id,
        }));
      }

      router.refresh();
    } catch (error) {
      setMessage(error.message || "Something went wrong.");
      setMessageError(true);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(experimentId) {
    if (!window.confirm("Delete this experiment and all its variants?")) {
      return;
    }

    setMessage("");
    setMessageError(false);

    try {
      const result = await deleteProductExperiment(experimentId);

      if (!result.success) {
        setMessage(result.message || "Experiment could not be deleted.");
        setMessageError(true);
        return;
      }

      if (form.id === experimentId) {
        setForm(createEmptyForm());
      }

      setMessage(result.message || "Experiment deleted.");
      router.refresh();
    } catch (error) {
      setMessage(error.message || "Something went wrong.");
      setMessageError(true);
    }
  }

  const availableProducts = products.filter(
    (product) => product.product_type === form.product_type
  );

  const totalWeight = form.variants.reduce(
    (total, variant) => total + Number(variant.traffic_weight || 0),
    0
  );

  return (
    <div style={{ display: "grid", gap: "28px" }}>
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>{form.id ? "Edit experiment" : "Create experiment"}</h2>
            <p className="muted">
              Configure the product, traffic allocation and variant content.
            </p>
          </div>

          {form.id && (
            <button
              type="button"
              className="button secondary"
              onClick={startNewExperiment}
            >
              + New experiment
            </button>
          )}
        </div>

        {message && (
          <div
            role="status"
            style={{
              padding: "12px",
              marginBottom: "18px",
              borderRadius: "8px",
              background: messageError ? "#fff0ed" : "#edf8e8",
              color: messageError ? "#a22d1e" : "#285c2c",
            }}
          >
            {message}
          </div>
        )}

        <form onSubmit={handleSave}>
          <div style={fieldStyle}>
            <label style={labelStyle}>Product type</label>
            <select
              style={inputStyle}
              value={form.product_type}
              disabled={Boolean(form.id)}
              onChange={(event) => {
                setForm((current) => ({
                  ...current,
                  product_type: event.target.value,
                  product_id: "",
                }));
              }}
            >
              <option value="physical">Physical product</option>
              <option value="digital">Digital product</option>
            </select>
          </div>

          <div style={fieldStyle}>
            <label style={labelStyle}>Product</label>
            <select
              required
              style={inputStyle}
              value={form.product_id}
              disabled={Boolean(form.id)}
              onChange={(event) =>
                updateForm("product_id", event.target.value)
              }
            >
              <option value="">Select a product</option>

              {availableProducts.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} — {product.status}
                </option>
              ))}
            </select>
          </div>

          <div style={fieldStyle}>
            <label style={labelStyle}>Experiment name</label>
            <input
              required
              style={inputStyle}
              value={form.experiment_name}
              onChange={(event) =>
                updateForm("experiment_name", event.target.value)
              }
              placeholder="Example: Product description test"
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "16px",
            }}
          >
            <div style={fieldStyle}>
              <label style={labelStyle}>Status</label>
              <select
                style={inputStyle}
                value={form.status}
                onChange={(event) =>
                  updateForm("status", event.target.value)
                }
              >
                <option value="draft">Draft</option>
                <option value="running">Running / Published</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div style={fieldStyle}>
              <label style={labelStyle}>Experiment traffic (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                required
                style={inputStyle}
                value={form.traffic_percentage}
                onChange={(event) =>
                  updateForm(
                    "traffic_percentage",
                    Number(event.target.value)
                  )
                }
              />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              margin: "28px 0 16px",
            }}
          >
            <div>
              <h3 style={{ margin: 0 }}>Experiment variants</h3>
              <p className="muted" style={{ margin: "5px 0 0" }}>
                Choose one control and distribute 100% of variant traffic.
              </p>
            </div>

            <button
              type="button"
              className="button secondary"
              onClick={addVariant}
              disabled={form.variants.length >= 26}
            >
              + Add variant
            </button>
          </div>

          {form.variants.map((variant, index) => (
            <div
              key={`${variant.variant_key}-${index}`}
              style={{
                border: "1px solid #dfe4dc",
                borderRadius: "12px",
                padding: "18px",
                marginBottom: "14px",
                background: "#fbfcf9",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  marginBottom: "16px",
                }}
              >
                <strong>
                  Variant {variant.variant_key}
                  {variant.is_control ? " — Control" : ""}
                </strong>

                {form.variants.length > 2 && (
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => removeVariant(index)}
                  >
                    Remove
                  </button>
                )}
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "14px",
                }}
              >
                <div>
                  <label style={labelStyle}>Variant name</label>
                  <input
                    required
                    style={inputStyle}
                    value={variant.variant_name}
                    onChange={(event) =>
                      updateVariant(
                        index,
                        "variant_name",
                        event.target.value
                      )
                    }
                  />
                </div>

                <div>
                  <label style={labelStyle}>Traffic weight (%)</label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    max="100"
                    step="0.01"
                    style={inputStyle}
                    value={variant.traffic_weight}
                    onChange={(event) =>
                      updateVariant(
                        index,
                        "traffic_weight",
                        Number(event.target.value)
                      )
                    }
                  />
                </div>
              </div>

              <div style={{ marginTop: "16px" }}>
                <label style={labelStyle}>
                  Variant description
                </label>

                <textarea
                  rows={5}
                  style={inputStyle}
                  value={variant.content?.description || ""}
                  onChange={(event) =>
                    updateVariantDescription(index, event.target.value)
                  }
                  placeholder="Enter the description visitors assigned to this variant should see."
                />
              </div>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "9px",
                  marginTop: "15px",
                  fontSize: "14px",
                }}
              >
                <input
                  type="radio"
                  name="control-variant"
                  checked={Boolean(variant.is_control)}
                  onChange={() => selectControl(index)}
                />
                Use as control variant
              </label>
            </div>
          ))}

          <div
            style={{
              margin: "18px 0",
              fontWeight: 600,
              color: Math.abs(totalWeight - 100) < 0.01
                ? "#285c2c"
                : "#a22d1e",
            }}
          >
            Total variant traffic: {totalWeight.toFixed(2)}%
            {Math.abs(totalWeight - 100) >= 0.01 &&
              " — must equal 100%"}
          </div>

          <button
            type="submit"
            className="button primary"
            disabled={
              saving ||
              form.variants.length < 2 ||
              Math.abs(totalWeight - 100) >= 0.01 ||
              !form.product_id
            }
          >
            {saving
              ? "Saving..."
              : form.status === "running"
                ? "Save and publish experiment"
                : "Save experiment"}
          </button>
        </form>
      </section>

      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Existing experiments</h2>
            <p className="muted">
              Edit, publish, pause or delete your product experiments.
            </p>
          </div>
          <span className="admin-result-count">
            {experiments.length} experiments
          </span>
        </div>

        {experiments.length === 0 ? (
          <p className="muted">No experiments created yet.</p>
        ) : (
          <div style={{ display: "grid", gap: "12px" }}>
            {experiments.map((experiment) => {
              const product = products.find(
                (item) =>
                  item.id === experiment.product_id &&
                  item.product_type === experiment.product_type
              );

              return (
                <div
                  key={experiment.id}
                  style={{
                    border: "1px solid #dfe4dc",
                    borderRadius: "10px",
                    padding: "16px",
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    gap: "14px",
                  }}
                >
                  <div>
                    <strong>{experiment.experiment_name}</strong>
                    <p className="muted" style={{ margin: "5px 0" }}>
                      {product?.name || "Product"} · {experiment.product_type}
                    </p>
                    <p className="muted" style={{ margin: "5px 0" }}>
                      Status: {experiment.status} · Traffic:{" "}
                      {experiment.traffic_percentage}%
                    </p>
                    <p className="muted" style={{ margin: "5px 0" }}>
                      {(experiment.variants || [])
                        .map(
                          (variant) =>
                            `${variant.variant_key}: ${variant.variant_name}`
                        )
                        .join(" · ")}
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      type="button"
                      className="button secondary"
                      onClick={() => editExperiment(experiment)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="button secondary"
                      onClick={() => handleDelete(experiment.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
