
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function formatMoney(value, currency = "AED") {
  return new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: currency || "AED",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-AE").format(Number(value) || 0);
}

function formatRate(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  return `${(number <= 1 ? number * 100 : number).toFixed(1)}%`;
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
  });
}

function MetricCard({ label, value, description }) {
  return (
    <div className="admin-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      {description && <small>{description}</small>}
    </div>
  );
}

function DataTable({ columns, rows, error, emptyMessage }) {
  if (error) {
    return (
      <p className="admin-empty-state">
        Unable to load data: {error}
      </p>
    );
  }

  if (!rows?.length) {
    return <p className="admin-empty-state">{emptyMessage}</p>;
  }

  return (
    <div className="admin-table-scroll">
      <table className="admin-products-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.label}>{column.label}</th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id || row.product_id || row.customer_email || index}>
              {columns.map((column) => (
                <td key={column.label}>
                  {column.render
                    ? column.render(row)
                    : row[column.key] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AnalyticsPanel({ title, description, children }) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <h2>{title}</h2>
          <p className="muted">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export default async function AdminAnalyticsPage() {
  const supabase = await createClient();

  if (!supabase) {
    redirect("/login?next=/admin/analytics");
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login?next=/admin/analytics");
  }

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_admin");

  if (adminError || isAdmin !== true) {
    redirect("/admin");
  }

  const [
    revenueResult,
    productResult,
    channelResult,
    attributionResult,
    repeatResult,
    cohortResult,
    customerResult,
  ] = await Promise.all([
    supabase
      .from("analytics_revenue_summary")
      .select("*"),

    supabase
      .from("analytics_product_performance")
      .select("*")
      .order("product_revenue", { ascending: false })
      .limit(10),

    supabase
      .from("analytics_channel_performance")
      .select("*")
      .order("attributed_revenue", { ascending: false })
      .limit(10),

    supabase
      .from("analytics_marketing_attribution")
      .select("*")
      .order("attributed_revenue", { ascending: false })
      .limit(10),

    supabase
      .from("analytics_repeat_purchase")
      .select("*"),

    supabase
      .from("analytics_customer_cohorts")
      .select("*")
      .order("activity_month", { ascending: false })
      .limit(20),

    supabase
      .from("analytics_customer_summary")
      .select("*")
      .order("lifetime_revenue", { ascending: false })
      .limit(10),
  ]);

  const revenue = revenueResult.data || [];
  const products = productResult.data || [];
  const channels = channelResult.data || [];
  const attribution = attributionResult.data || [];
  const repeat = repeatResult.data || [];
  const cohorts = cohortResult.data || [];
  const customers = customerResult.data || [];

  const errors = {
    revenue: revenueResult.error?.message,
    products: productResult.error?.message,
    channels: channelResult.error?.message,
    attribution: attributionResult.error?.message,
    repeat: repeatResult.error?.message,
    cohorts: cohortResult.error?.message,
    customers: customerResult.error?.message,
  };

  const totalPaidOrders = revenue.reduce(
    (total, row) => total + Number(row.paid_orders || 0),
    0
  );

  const repeatData = repeat[0] || {};

  return (
    <main className="admin-products-page">
      <div className="admin-page-heading">
        <div>
          <div className="eyebrow">GROWTH / PERFORMANCE</div>
          <h1 className="admin-title">Analytics</h1>
          <p className="muted">
            Understand revenue, products, customers and marketing performance.
          </p>
        </div>
      </div>

      <section className="admin-product-stats">
        <MetricCard
          label="Paid orders"
          value={errors.revenue ? "—" : formatNumber(totalPaidOrders)}
          description="Across available currencies"
        />

        <MetricCard
          label="Total customers"
          value={errors.repeat ? "—" : formatNumber(repeatData.total_customers)}
          description="Customers with purchase history"
        />

        <MetricCard
          label="Repeat customers"
          value={errors.repeat ? "—" : formatNumber(repeatData.repeat_customers)}
          description="Customers with multiple purchases"
        />

        <MetricCard
          label="Repeat purchase rate"
          value={errors.repeat ? "—" : formatRate(repeatData.repeat_purchase_rate)}
          description="Share of customers who purchased again"
        />
      </section>

      <AnalyticsPanel
        title="Revenue overview"
        description="Paid revenue and average order value, separated by currency."
      >
        {errors.revenue ? (
          <p className="admin-empty-state">
            Unable to load revenue: {errors.revenue}
          </p>
        ) : (
          <div className="admin-product-stats">
            {revenue.map((row) => (
              <MetricCard
                key={row.currency}
                label={`Revenue (${row.currency})`}
                value={formatMoney(row.total_revenue, row.currency)}
                description={`${formatNumber(row.paid_orders)} paid orders · AOV ${formatMoney(row.average_order_value, row.currency)}`}
              />
            ))}
            {revenue.length === 0 && (
              <p className="admin-empty-state">
                No revenue data available yet.
              </p>
            )}
          </div>
        )}
      </AnalyticsPanel>

      <AnalyticsPanel
        title="Product performance"
        description="Products ranked by revenue generated."
      >
        <DataTable
          error={errors.products}
          rows={products}
          emptyMessage="No product performance data available."
          columns={[
            {
              label: "Product",
              render: (row) => <strong>{row.product_name}</strong>,
            },
            {
              label: "Orders",
              render: (row) => formatNumber(row.orders_count),
            },
            {
              label: "Units sold",
              render: (row) => formatNumber(row.units_sold),
            },
            {
              label: "Revenue",
              render: (row) => formatMoney(row.product_revenue, row.currency),
            },
            {
              label: "Average selling price",
              render: (row) =>
                formatMoney(row.average_selling_price, row.currency),
            },
          ]}
        />
      </AnalyticsPanel>

      <AnalyticsPanel
        title="Marketing channel performance"
        description="Compare attributed revenue and customer acquisition across channels."
      >
        <DataTable
          error={errors.channels}
          rows={channels}
          emptyMessage="No channel performance data available."
          columns={[
            { label: "Source", key: "source" },
            { label: "Medium", key: "medium" },
            { label: "Campaign", key: "campaign" },
            {
              label: "Paid orders",
              render: (row) => formatNumber(row.paid_orders),
            },
            {
              label: "Customers",
              render: (row) => formatNumber(row.unique_customers),
            },
            {
              label: "Revenue",
              render: (row) => formatMoney(row.attributed_revenue, row.currency),
            },
            {
              label: "Revenue / customer",
              render: (row) =>
                formatMoney(row.revenue_per_customer, row.currency),
            },
          ]}
        />
      </AnalyticsPanel>

      <AnalyticsPanel
        title="Marketing attribution"
        description="Review the revenue attributed to each source, medium and campaign."
      >
        <DataTable
          error={errors.attribution}
          rows={attribution}
          emptyMessage="No marketing attribution data available."
          columns={[
            { label: "Source", key: "attribution_source" },
            { label: "Medium", key: "attribution_medium" },
            { label: "Campaign", key: "attribution_campaign" },
            {
              label: "Orders",
              render: (row) => formatNumber(row.paid_orders),
            },
            {
              label: "Customers",
              render: (row) => formatNumber(row.unique_customers),
            },
            {
              label: "Revenue",
              render: (row) =>
                formatMoney(row.attributed_revenue, row.currency),
            },
            {
              label: "Average order",
              render: (row) =>
                formatMoney(row.average_order_value, row.currency),
            },
          ]}
        />
      </AnalyticsPanel>

      <AnalyticsPanel
        title="Repeat purchase performance"
        description="Understand how much revenue comes from returning customers."
      >
        {errors.repeat ? (
          <p className="admin-empty-state">
            Unable to load repeat purchase data: {errors.repeat}
          </p>
        ) : repeat.length === 0 ? (
          <p className="admin-empty-state">
            No repeat purchase data available.
          </p>
        ) : (
          <div className="admin-product-stats">
            <MetricCard
              label="One-time customers"
              value={formatNumber(repeatData.one_time_customers)}
            />
            <MetricCard
              label="Repeat customers"
              value={formatNumber(repeatData.repeat_customers)}
            />
            <MetricCard
              label="Repeat purchase rate"
              value={formatRate(repeatData.repeat_purchase_rate)}
            />
            <MetricCard
              label="Repeat customer revenue"
              value={formatNumber(repeatData.repeat_customer_revenue)}
              description="Currency as stored in the analytics view"
            />
          </div>
        )}
      </AnalyticsPanel>

      <AnalyticsPanel
        title="Customer cohort retention"
        description="Track customer activity by first-purchase month."
      >
        <DataTable
          error={errors.cohorts}
          rows={cohorts}
          emptyMessage="No customer cohort data available."
          columns={[
            {
              label: "Cohort month",
              render: (row) => formatDate(row.cohort_month),
            },
            {
              label: "Activity month",
              render: (row) => formatDate(row.activity_month),
            },
            {
              label: "Months since first purchase",
              render: (row) => formatNumber(row.months_since_first_purchase),
            },
            {
              label: "Cohort size",
              render: (row) => formatNumber(row.cohort_size),
            },
            {
              label: "Active customers",
              render: (row) => formatNumber(row.active_customers),
            },
            {
              label: "Retention",
              render: (row) => formatRate(row.retention_rate),
            },
            {
              label: "Revenue",
              render: (row) => formatNumber(row.revenue),
            },
          ]}
        />
      </AnalyticsPanel>

      <AnalyticsPanel
        title="Top customers"
        description="Customers ranked by lifetime revenue."
      >
        <DataTable
          error={errors.customers}
          rows={customers}
          emptyMessage="No customer analytics available."
          columns={[
            { label: "Customer", key: "customer_email" },
            {
              label: "Orders",
              render: (row) => formatNumber(row.paid_orders),
            },
            {
              label: "Lifetime revenue",
              render: (row) => formatNumber(row.lifetime_revenue),
            },
            {
              label: "Average order",
              render: (row) => formatNumber(row.average_order_value),
            },
            {
              label: "First purchase",
              render: (row) => formatDate(row.first_purchase),
            },
            {
              label: "Last purchase",
              render: (row) => formatDate(row.last_purchase),
            },
            { label: "Segment", key: "customer_segment" },
          ]}
        />
      </AnalyticsPanel>
    </main>
  );
}
