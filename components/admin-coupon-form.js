
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createCoupon } from "@/app/admin/actions";

export default function AdminCouponForm() {
  const router = useRouter();

  const [form, setForm] = useState({
    code: "",
    description: "",
    discount_type: "percentage",
    discount_value: "",
    minimum_order_amount: "0",
    starts_at: "",
    expires_at: "",
    usage_limit: "",
    is_active: true,
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function updateField(event) {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const result = await createCoupon(form);

    setLoading(false);
    setMessage(result.message);

    if (result.success) {
      setForm({
        code: "",
        description: "",
        discount_type: "percentage",
        discount_value: "",
        minimum_order_amount: "0",
        starts_at: "",
        expires_at: "",
        usage_limit: "",
        is_active: true,
      });

      router.refresh();
    }
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <h2>Create coupon</h2>
          <p>Create a discount code for your customers.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="admin-coupon-form">
        <div className="admin-coupon-grid">
          <label>
            Coupon code
            <input
              name="code"
              value={form.code}
              onChange={updateField}
              placeholder="WELCOME10"
              required
            />
          </label>

          <label>
            Description
            <input
              name="description"
              value={form.description}
              onChange={updateField}
              placeholder="Welcome discount"
            />
          </label>

          <label>
            Discount type
            <select
              name="discount_type"
              value={form.discount_type}
              onChange={updateField}
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed amount (AED)</option>
            </select>
          </label>

          <label>
            Discount value
            <input
              name="discount_value"
              type="number"
              min="0.01"
              step="0.01"
              value={form.discount_value}
              onChange={updateField}
              placeholder="10"
              required
            />
          </label>

          <label>
            Minimum order amount (AED)
            <input
              name="minimum_order_amount"
              type="number"
              min="0"
              step="0.01"
              value={form.minimum_order_amount}
              onChange={updateField}
            />
          </label>

          <label>
            Usage limit
            <input
              name="usage_limit"
              type="number"
              min="1"
              step="1"
              value={form.usage_limit}
              onChange={updateField}
              placeholder="Unlimited if empty"
            />
          </label>

          <label>
            Start date and time
            <input
              name="starts_at"
              type="datetime-local"
              value={form.starts_at}
              onChange={updateField}
            />
          </label>

          <label>
            Expiry date and time
            <input
              name="expires_at"
              type="datetime-local"
              value={form.expires_at}
              onChange={updateField}
            />
          </label>
        </div>

        <label className="admin-coupon-active">
          <input
            name="is_active"
            type="checkbox"
            checked={form.is_active}
            onChange={updateField}
          />
          Coupon is active
        </label>

        {message && (
          <p role="status" className="admin-coupon-message">
            {message}
          </p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? "Saving..." : "Create coupon"}
        </button>
      </form>
    </section>
  );
}
