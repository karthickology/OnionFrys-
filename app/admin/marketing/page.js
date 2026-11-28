
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminCouponForm from "@/components/admin-coupon-form";

export const dynamic = "force-dynamic";

function formatDate(value) {
  if (!value) return "No expiry";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDiscount(coupon) {
  if (coupon.discount_type === "percentage") {
    return `${Number(coupon.discount_value)}%`;
  }

  return new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: "AED",
  }).format(Number(coupon.discount_value) || 0);
}

function getCouponStatus(coupon) {
  const now = new Date();

  if (!coupon.is_active) return "Inactive";

  if (coupon.starts_at && new Date(coupon.starts_at) > now) {
    return "Scheduled";
  }

  if (coupon.expires_at && new Date(coupon.expires_at) < now) {
    return "Expired";
  }

  if (
    coupon.usage_limit !== null &&
    Number(coupon.usage_count || 0) >= Number(coupon.usage_limit)
  ) {
    return "Limit reached";
  }

  return "Active";
}

function getStatusClass(status) {
  if (status === "Active") return "active";
  if (status === "Scheduled") return "scheduled";
  if (status === "Inactive") return "inactive";
  if (status === "Expired" || status === "Limit reached") return "out";
  return "";
}

export default async function AdminMarketingPage() {
  const supabase = await createClient();

  if (!supabase) redirect("/login?next=/admin/marketing");

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login?next=/admin/marketing");
  }

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_admin");

  if (adminError || isAdmin !== true) {
    redirect("/admin");
  }

  const [
    { data: coupons, error: couponsError },
    { data: redemptions, error: redemptionsError },
  ] = await Promise.all([
    supabase
      .from("coupons")
      .select(`
        id,
        code,
        description,
        discount_type,
        discount_value,
        minimum_order_amount,
        starts_at,
        expires_at,
        usage_limit,
        usage_count,
        is_active,
        created_at
      `)
      .order("created_at", { ascending: false }),

    supabase
      .from("coupon_redemptions")
      .select(`
        id,
        coupon_id,
        order_id,
        customer_email,
        discount_amount,
        created_at
      `)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const allCoupons = coupons || [];
  const allRedemptions = redemptions || [];

  const couponStatuses = allCoupons.map((coupon) => ({
    ...coupon,
    displayStatus: getCouponStatus(coupon),
  }));

  const activeCoupons = couponStatuses.filter(
    (coupon) => coupon.displayStatus === "Active"
  ).length;

  const scheduledCoupons = couponStatuses.filter(
    (coupon) => coupon.displayStatus === "Scheduled"
  ).length;

  const totalRedemptions = allCoupons.reduce(
    (total, coupon) => total + Number(coupon.usage_count || 0),
    0
  );

  const totalDiscount = allRedemptions.reduce(
    (total, redemption) =>
      total + Number(redemption.discount_amount || 0),
    0
  );

  const couponById = new Map(
    allCoupons.map((coupon) => [coupon.id, coupon])
  );

  return (
    <main className="admin-products-page">
      <div className="admin-page-heading">
        <div>
          <div className="eyebrow">GROWTH / PROMOTIONS</div>
          <h1 className="admin-title">Marketing</h1>
          <p className="muted">
            Manage store discount codes and monitor coupon usage.
          </p>
        </div>
      </div>

      <AdminCouponForm />

      <section className="admin-product-stats">
        <div className="admin-stat-card">
          <span>Total coupons</span>
          <strong>{allCoupons.length}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Active coupons</span>
          <strong>{activeCoupons}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Scheduled coupons</span>
          <strong>{scheduledCoupons}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Total redemptions</span>
          <strong>{totalRedemptions}</strong>
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Coupon performance</h2>
            <p className="muted">
              Total discounts recorded in the latest 20 redemption records.
            </p>
          </div>
        </div>

        <div className="admin-stat-card">
          <span>Recorded discount value</span>
          <strong>
            {new Intl.NumberFormat("en-AE", {
              style: "currency",
              currency: "AED",
            }).format(totalDiscount)}
          </strong>
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Discount coupons</h2>
            <p className="muted">
              Review discount rules, usage and expiry dates.
            </p>
          </div>
          <span className="admin-result-count">
            {allCoupons.length} coupons
          </span>
        </div>

        {couponsError ? (
          <p>Unable to load coupons: {couponsError.message}</p>
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-products-table">
              <thead>
                <tr>
                  <th>Coupon</th>
                  <th>Discount</th>
                  <th>Minimum order</th>
                  <th>Usage</th>
                  <th>Expires</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {couponStatuses.map((coupon) => (
                  <tr key={coupon.id}>
                    <td>
                      <div className="admin-product-identity">
                        <strong>{coupon.code}</strong>
                        <small>{coupon.description || "No description"}</small>
                      </div>
                    </td>

                    <td>
                      <strong>{formatDiscount(coupon)}</strong>
                    </td>

                    <td>
                      {coupon.minimum_order_amount === null
                        ? "None"
                        : formatDiscount({
                            discount_type: "fixed",
                            discount_value: coupon.minimum_order_amount,
                          })}
                    </td>

                    <td>
                      {coupon.usage_count || 0}
                      {" / "}
                      {coupon.usage_limit ?? "Unlimited"}
                    </td>

                    <td>{formatDate(coupon.expires_at)}</td>

                    <td>
                      <span
                        className={`admin-inventory-status ${getStatusClass(
                          coupon.displayStatus
                        )}`}
                      >
                        {coupon.displayStatus}
                      </span>
                    </td>
                  </tr>
                ))}

                {allCoupons.length === 0 && (
                  <tr>
                    <td colSpan={6} className="admin-empty-state">
                      No coupons created yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Recent coupon redemptions</h2>
            <p className="muted">
              Latest 20 recorded coupon uses.
            </p>
          </div>
        </div>

        {redemptionsError ? (
          <p>Unable to load redemptions: {redemptionsError.message}</p>
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-products-table">
              <thead>
                <tr>
                  <th>Coupon</th>
                  <th>Customer</th>
                  <th>Discount value</th>
                  <th>Redeemed</th>
                </tr>
              </thead>

              <tbody>
                {allRedemptions.map((redemption) => {
                  const coupon = couponById.get(redemption.coupon_id);

                  return (
                    <tr key={redemption.id}>
                      <td>
                        <strong>{coupon?.code || "Unknown coupon"}</strong>
                      </td>
                      <td>{redemption.customer_email || "—"}</td>
                      <td>
                        {new Intl.NumberFormat("en-AE", {
                          style: "currency",
                          currency: "AED",
                        }).format(Number(redemption.discount_amount) || 0)}
                      </td>
                      <td>{formatDate(redemption.created_at)}</td>
                    </tr>
                  );
                })}

                {allRedemptions.length === 0 && (
                  <tr>
                    <td colSpan={4} className="admin-empty-state">
                      No coupon redemptions recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
