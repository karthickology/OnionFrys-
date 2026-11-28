
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createCoupon } from "@/app/admin/actions";

const initialForm = {
  code: "",
  description: "",
  discount_type: "percentage",
  discount_value: "",
  minimum_order_amount: "0",
  starts_at: "",
  expires_at: "",
  usage_limit: "",
  is_active: true,
};

export default function AdminCouponForm() {
  const router = useRouter();

  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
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

    try {
      const result = await createCoupon(form);

      setSuccess(result.success);
      setMessage(result.message);

      if (result.success) {
        setForm({ ...initialForm });
        router.refresh();
      }
    } catch {
      setSuccess(false);
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="admin-panel admin-coupon-builder">
      <div className="admin-coupon-heading">
        <div>
          <span className="admin-coupon-eyebrow">PROMOTION MANAGEMENT</span>
          <h2>Create a new coupon</h2>
          <p>
            Configure a discount code that customers can use at checkout.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="admin-coupon-section">
          <div className="admin-coupon-section-heading">
            <span className="admin-coupon-number">01</span>
            <div>
              <h3>Coupon details</h3>
              <p>Give your promotion a code and description.</p>
            </div>
          </div>

          <div className="admin-coupon-fields">
            <label className="admin-coupon-field">
              <span>Coupon code <b>*</b></span>
              <input
                name="code"
                value={form.code}
                onChange={updateField}
                placeholder="e.g. WELCOME10"
                required
              />
              <small>Customers enter this code at checkout.</small>
            </label>

            <label className="admin-coupon-field">
              <span>Description</span>
              <input
                name="description"
                value={form.description}
                onChange={updateField}
                placeholder="e.g. Welcome discount for new customers"
              />
              <small>Internal description to help identify the promotion.</small>
            </label>
          </div>
        </div>

        <div className="admin-coupon-section">
          <div className="admin-coupon-section-heading">
            <span className="admin-coupon-number">02</span>
            <div>
              <h3>Discount configuration</h3>
              <p>Choose the discount and any minimum order requirement.</p>
            </div>
          </div>

          <div className="admin-coupon-fields admin-coupon-fields-three">
            <label className="admin-coupon-field">
              <span>Discount type <b>*</b></span>
              <select
                name="discount_type"
                value={form.discount_type}
                onChange={updateField}
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed amount (AED)</option>
              </select>
            </label>

            <label className="admin-coupon-field">
              <span>Discount value <b>*</b></span>
              <input
                name="discount_value"
                type="number"
                min="0.01"
                step="0.01"
                value={form.discount_value}
                onChange={updateField}
                placeholder={
                  form.discount_type === "percentage" ? "10" : "20.00"
                }
                required
              />
            </label>

            <label className="admin-coupon-field">
              <span>Minimum order (AED)</span>
              <input
                name="minimum_order_amount"
                type="number"
                min="0"
                step="0.01"
                value={form.minimum_order_amount}
                onChange={updateField}
                placeholder="0"
              />
            </label>
          </div>
        </div>

        <div className="admin-coupon-section">
          <div className="admin-coupon-section-heading">
            <span className="admin-coupon-number">03</span>
            <div>
              <h3>Validity period</h3>
              <p>Set when customers can use this coupon.</p>
            </div>
          </div>

          <div className="admin-coupon-fields">
            <label className="admin-coupon-field">
              <span>Start date and time</span>
              <input
                name="starts_at"
                type="datetime-local"
                value={form.starts_at}
                onChange={updateField}
              />
              <small>Leave empty to make it available immediately.</small>
            </label>

            <label className="admin-coupon-field">
              <span>Expiry date and time</span>
              <input
                name="expires_at"
                type="datetime-local"
                value={form.expires_at}
                onChange={updateField}
              />
              <small>Leave empty if the coupon has no expiry date.</small>
            </label>
          </div>
        </div>

        <div className="admin-coupon-section">
          <div className="admin-coupon-section-heading">
            <span className="admin-coupon-number">04</span>
            <div>
              <h3>Usage and status</h3>
              <p>Control how often the coupon can be redeemed.</p>
            </div>
          </div>

          <div className="admin-coupon-fields">
            <label className="admin-coupon-field">
              <span>Maximum redemptions</span>
              <input
                name="usage_limit"
                type="number"
                min="1"
                step="1"
                value={form.usage_limit}
                onChange={updateField}
                placeholder="Unlimited"
              />
              <small>Leave empty for unlimited redemptions.</small>
            </label>

            <label className="admin-coupon-active-option">
              <input
                name="is_active"
                type="checkbox"
                checked={form.is_active}
                onChange={updateField}
              />
              <span>
                <strong>Activate this coupon</strong>
                <small>
                  Active coupons can be used when their validity conditions are met.
                </small>
              </span>
            </label>
          </div>
        </div>

        {message && (
          <div
            className={`admin-coupon-feedback ${
              success ? "is-success" : "is-error"
            }`}
            role="status"
          >
            {message}
          </div>
        )}

        <div className="admin-coupon-actions">
          <p>Fields marked * are required.</p>
          <button type="submit" disabled={loading}>
            {loading ? "Creating coupon..." : "Create coupon"}
          </button>
        </div>
      </form>
    </section>
  );
}
