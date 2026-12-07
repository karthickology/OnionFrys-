
import "../digital-admin.css";

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireDigitalAdmin } from "@/lib/digital/admin";
import DigitalProductForm from "@/components/admin/digital-product-form";

export const metadata = {
  title: "Edit Digital Product | OnionFrys Admin",
};

export default async function EditDigitalProductPage({ params }) {
  const auth = await requireDigitalAdmin();

  if (!auth.ok) {
    redirect("/login");
  }

  const { id } = await params;

  const { data: product, error } = await auth.supabase
    .from("digital_products")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !product) {
    notFound();
  }

  return (
    <main className="digital-admin-page">
      <Link href="/admin/digital-products">
        ← Back to digital products
      </Link>

      <header className="digital-admin-page-header">
        <div>
          <span>ONIONFRYS ADMIN</span>
          <h1>Edit product</h1>
          <p>Update product information and publishing status.</p>
        </div>
      </header>

      <DigitalProductForm product={product} />
    </main>
  );
}
