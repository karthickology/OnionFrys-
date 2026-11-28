
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminCustomers from "@/components/admin-customers";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const supabase = await createClient();

  if (!supabase) redirect("/login?next=/admin/customers");

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login?next=/admin/customers");
  }

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_admin");

  if (adminError || isAdmin !== true) {
    redirect("/admin");
  }

  const { data: customers, error: customersError } =
    await supabase.rpc("get_admin_customers");

  const { data: orders, error: ordersError } = await supabase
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
  const allCustomers = customers || [];

  const paidOrders = allOrders.filter(
    (order) => order.payment_status === "paid"
  );

  return (
    <main className="admin-products-page">
      <div className="admin-page-heading">
        <div>
          <div className="eyebrow">CUSTOMER RELATIONSHIPS</div>
          <h1 className="admin-title">Customers</h1>
          <p className="muted">
            Understand customer segments, purchase history and value.
          </p>
        </div>
      </div>

      <section className="admin-product-stats">
        <div className="admin-stat-card">
          <span>Total customers</span>
          <strong>{allCustomers.length}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Paid orders loaded</span>
          <strong>{paidOrders.length}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Repeat customers</span>
          <strong>
            {allCustomers.filter(
              (customer) =>
                Number(customer.paid_orders || 0) >= 2
            ).length}
          </strong>
        </div>

        <div className="admin-stat-card">
          <span>Customers with no purchases</span>
          <strong>
            {allCustomers.filter(
              (customer) =>
                Number(customer.paid_orders || 0) === 0
            ).length}
          </strong>
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Customer database</h2>
            <p className="muted">
              Search customers, review segments and inspect purchase history.
            </p>
          </div>
          <span className="admin-result-count">
            {allCustomers.length} customers
          </span>
        </div>

        {customersError ? (
          <p>
            Unable to load customers: {customersError.message}
          </p>
        ) : ordersError ? (
          <p>
            Unable to load orders: {ordersError.message}
          </p>
        ) : (
          <AdminCustomers
            initialCustomers={allCustomers}
            initialOrders={allOrders}
          />
        )}
      </section>
    </main>
  );
}
