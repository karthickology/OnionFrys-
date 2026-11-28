import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function getAvailableStock(row) {
  return Math.max(
    0,
    Number(row.quantity_on_hand ?? 0) -
      Number(row.reserved_quantity ?? 0)
  );
}

function getStockStatus(stock) {
  if (stock === null) return "Not tracked";
  if (stock === 0) return "Out of stock";
  if (stock <= 5) return "Low stock";
  return "In stock";
}

function getStatusClass(stock) {
  if (stock === null) return "untracked";
  if (stock === 0) return "out";
  if (stock <= 5) return "low";
  return "in";
}

export default async function AdminInventoryPage() {
  const supabase = await createClient();

  if (!supabase) redirect("/login?next=/admin/inventory");

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login?next=/admin/inventory");
  }

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_admin");

  if (adminError || isAdmin !== true) {
    redirect("/admin");
  }

  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id,name,slug,status")
    .order("name");

  if (productsError) {
    return (
      <main className="admin-products-page">
        <h1 className="admin-title">Inventory</h1>
        <p>Unable to load products: {productsError.message}</p>
      </main>
    );
  }

  const productRows = products ?? [];
  const productIds = productRows.map((product) => product.id);

  let variants = [];
  let inventoryRows = [];

  if (productIds.length > 0) {
    const { data: variantRows, error: variantError } = await supabase
      .from("product_variants")
      .select("id,product_id,sku,is_active,is_default")
      .in("product_id", productIds)
      .eq("is_active", true)
      .order("is_default", { ascending: false });

    if (variantError) {
      return (
        <main className="admin-products-page">
          <h1 className="admin-title">Inventory</h1>
          <p>Unable to load product variants: {variantError.message}</p>
        </main>
      );
    }

    variants = variantRows ?? [];

    const variantIds = variants.map((variant) => variant.id);

    if (variantIds.length > 0) {
      const { data: stockRows, error: inventoryError } = await supabase
        .from("inventory")
        .select("variant_id,quantity_on_hand,reserved_quantity")
        .in("variant_id", variantIds);

      if (inventoryError) {
        return (
          <main className="admin-products-page">
            <h1 className="admin-title">Inventory</h1>
            <p>Unable to load inventory: {inventoryError.message}</p>
          </main>
        );
      }

      inventoryRows = stockRows ?? [];
    }
  }

  const stockByVariant = new Map(
    inventoryRows.map((row) => [row.variant_id, row])
  );

  const variantsByProduct = new Map();

  for (const variant of variants) {
    const list = variantsByProduct.get(variant.product_id) ?? [];
    list.push(variant);
    variantsByProduct.set(variant.product_id, list);
  }

  const inventory = productRows.map((product) => {
    const productVariants = variantsByProduct.get(product.id) ?? [];

    if (productVariants.length === 0) {
      return {
        ...product,
        sku: "—",
        stock: null,
        reserved: null,
      };
    }

    const variant =
      productVariants.find((item) => item.is_default) ??
      productVariants[0];

    const stockRow = stockByVariant.get(variant.id);

    if (!stockRow) {
      return {
        ...product,
        sku: variant.sku || "—",
        stock: null,
        reserved: null,
      };
    }

    return {
      ...product,
      sku: variant.sku || "—",
      stock: getAvailableStock(stockRow),
      reserved: Number(stockRow.reserved_quantity ?? 0),
    };
  });

  const trackedInventory = inventory.filter((item) => item.stock !== null);
  const totalAvailable = trackedInventory.reduce(
    (total, item) => total + item.stock,
    0
  );
  const lowStockCount = trackedInventory.filter(
    (item) => item.stock > 0 && item.stock <= 5
  ).length;
  const outOfStockCount = trackedInventory.filter(
    (item) => item.stock === 0
  ).length;

  return (
    <main className="admin-products-page">
      <div className="admin-page-heading">
        <div>
          <div className="eyebrow">STORE OPERATIONS</div>
          <h1 className="admin-title">Inventory</h1>
          <p className="muted">
            Review available stock for active product variants.
          </p>
        </div>
      </div>

      <section className="admin-product-stats">
        <div className="admin-stat-card">
          <span>Products</span>
          <strong>{inventory.length}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Available stock units</span>
          <strong>{totalAvailable}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Low stock</span>
          <strong>{lowStockCount}</strong>
          <small>1–5 units available</small>
        </div>

        <div className="admin-stat-card">
          <span>Out of stock</span>
          <strong>{outOfStockCount}</strong>
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Stock levels</h2>
            <p className="muted">
              Available stock excludes units already reserved.
            </p>
          </div>
        </div>

        <div className="admin-table-scroll">
          <table className="admin-products-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Product status</th>
                <th>Available stock</th>
                <th>Reserved</th>
                <th>Stock status</th>
              </tr>
            </thead>

            <tbody>
              {inventory.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="admin-product-identity">
                      <strong>{item.name}</strong>
                      <small>{item.slug}</small>
                    </div>
                  </td>
                  <td>{item.sku}</td>
                  <td>
                    <span className="admin-status-pill">
                      {item.status}
                    </span>
                  </td>
                  <td>
                    <strong>{item.stock === null ? "—" : item.stock}</strong>
                  </td>
                  <td>{item.reserved === null ? "—" : item.reserved}</td>
                  <td>
                    <span
                      className={`admin-inventory-status $DIL0`}
                    >
                      {getStockStatus(item.stock)}
                    </span>
                  </td>
                </tr>
              ))}

              {inventory.length === 0 && (
                <tr>
                  <td colSpan={6} className="admin-empty-state">
                    No products found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
