
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminOrders from "@/components/admin-orders";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const supabase = await createClient();

  if (!supabase) redirect("/login?next=/admin/orders");

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login?next=/admin/orders");
  }

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_admin");

  if (adminError || isAdmin !== true) {
    redirect("/admin");
  }

  const { data: orders, error } = await supabase
    .from("orders")
    .select(`
      id,
      user_id,
      order_number,
      customer_email,
      customer_name,
      status,
      payment_status,
      currency,
      total,
      created_at,
      order_items (
        id,
        product_name,
        quantity,
        unit_price,
        line_total
      )
    `)
    .order("created_at", { ascending: false })
    .limit(100);

  const allOrders = orders || [];

  const paidOrders = allOrders.filter(
    (order) => order.payment_status === "paid"
  );

  return (
    <main className="admin-products-page">
      <div className="admin-page-heading">
        <div>
          <div className="eyebrow">STORE OPERATIONS</div>
          <h1 className="admin-title">Orders</h1>
          <p className="muted">
            Review customer orders and manage order statuses.
          </p>
        </div>
      </div>

      <section className="admin-product-stats">
        <div className="admin-stat-card">
          <span>Orders loaded</span>
          <strong>{allOrders.length}</strong>
          <small>Latest 100 orders</small>
        </div>

        <div className="admin-stat-card">
          <span>Paid orders</span>
          <strong>{paidOrders.length}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Pending payment</span>
          <strong>
            {allOrders.filter(
              (order) => order.payment_status === "pending"
            ).length}
          </strong>
        </div>

        <div className="admin-stat-card">
          <span>Cancelled orders</span>
          <strong>
            {allOrders.filter(
              (order) => order.status === "cancelled"
            ).length}
          </strong>
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>All orders</h2>
            <p className="muted">
              Search orders, review details and update their status.
            </p>
          </div>
          <span className="admin-result-count">
            {allOrders.length} loaded
          </span>
        </div>

        {error ? (
          <p>Unable to load orders: {error.message}</p>
        ) : (
          <AdminOrders initialOrders={allOrders} />
        )}
      </section>
    </main>
  );
}
