
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminPromotionForm from "@/components/admin-promotion-form";

export const dynamic = "force-dynamic";

export default async function EditPromotionPage({ params }) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/admin/promotions/${id}`);
  }

  const { data: isAdmin } = await supabase.rpc("is_admin");

  if (!isAdmin) redirect("/");

  const { data: promotion, error } = await supabase
    .from("promotions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !promotion) notFound();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <Link
          href="/admin/promotions"
          className="text-sm font-medium text-gray-500 hover:text-gray-900"
        >
          ← Back to promotions
        </Link>

        <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-gray-500">
          Growth / Promotions
        </p>

        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-gray-900">
          Edit promotion
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Update this campaign's poster, destination and schedule.
        </p>
      </div>

      <AdminPromotionForm promotion={promotion} />
    </div>
  );
}
