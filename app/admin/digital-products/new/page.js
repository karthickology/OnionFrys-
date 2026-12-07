
import "../digital-admin.css";

import Link from "next/link";
import { redirect } from "next/navigation";
import { requireDigitalAdmin } from "@/lib/digital/admin";
import DigitalProductForm from "@/components/admin/digital-product-form";

export const metadata = {
  title: "Add Digital Product | OnionFrys Admin",
};

export default async function NewDigitalProductPage() {
  const auth = await requireDigitalAdmin();

  if (!auth.ok) {
    redirect("/login");
  }

  return (
    <main className="digital-admin-page">
      <Link href="/admin/digital-products">
        ← Back to digital products
      </Link>

      <header className="digital-admin-page-header">
        <div>
          <span>ONIONFRYS ADMIN</span>
          <h1>Add digital product</h1>
          <p>
            Create a digital product or external seller listing.
          </p>
        </div>
      </header>

      <DigitalProductForm />
    </main>
  );
}
