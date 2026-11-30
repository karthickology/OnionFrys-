
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function PromotionsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/admin/promotions");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/");

  const { data: promotions, error } = await supabase
    .from("promotions")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  const now = new Date();

  function getStatus(promotion) {
    if (promotion.status === "draft") return "Draft";
    if (promotion.starts_at && new Date(promotion.starts_at) > now) return "Scheduled";
    if (promotion.ends_at && new Date(promotion.ends_at) <= now) return "Expired";
    return "Published";
  }

  function formatDate(value) {
    if (!value) return "No limit";
    return new Intl.DateTimeFormat("en-AE", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  }

  const publishedCount = promotions?.filter(
    (item) => getStatus(item) === "Published"
  ).length || 0;

  const scheduledCount = promotions?.filter(
    (item) => getStatus(item) === "Scheduled"
  ).length || 0;

  const draftCount = promotions?.filter(
    (item) => getStatus(item) === "Draft"
  ).length || 0;

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">
            Growth / Marketing
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-gray-900">
            Promotions
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Manage homepage posters, campaign links and publishing schedules.
          </p>
        </div>

        <Link
          href="/admin/promotions/new"
          className="inline-flex items-center justify-center rounded-lg bg-gray-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-gray-700"
        >
          + Create promotion
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Published", value: publishedCount },
          { label: "Scheduled", value: scheduledCount },
          { label: "Drafts", value: draftCount },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-gray-200 bg-white p-5"
          >
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className="mt-2 text-3xl font-semibold text-gray-900">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
          <div>
            <h2 className="font-semibold text-gray-900">All promotions</h2>
            <p className="mt-1 text-sm text-gray-500">
              {promotions?.length || 0} campaign(s) in your store
            </p>
          </div>
        </div>

        {error ? (
          <div className="p-6 text-sm text-red-600">
            Could not load promotions: {error.message}
          </div>
        ) : !promotions?.length ? (
          <div className="px-6 py-16 text-center">
            <div className="text-4xl text-gray-300">▧</div>
            <h3 className="mt-4 font-semibold text-gray-900">
              No promotions created yet
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Upload your first poster to start a homepage campaign.
            </p>
            <Link
              href="/admin/promotions/new"
              className="mt-5 inline-flex rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
            >
              Create your first promotion
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">Promotion</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold">Starts</th>
                  <th className="px-6 py-4 font-semibold">Ends</th>
                  <th className="px-6 py-4 font-semibold">Order</th>
                  <th className="px-6 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {promotions.map((promotion) => {
                  const imageUrl = supabase.storage
                    .from("promotion-images")
                    .getPublicUrl(promotion.image_path).data.publicUrl;

                  const statusLabel = getStatus(promotion);

                  const statusStyle = {
                    Published: "bg-green-50 text-green-700",
                    Scheduled: "bg-blue-50 text-blue-700",
                    Draft: "bg-gray-100 text-gray-600",
                    Expired: "bg-red-50 text-red-700",
                  }[statusLabel];

                  return (
                    <tr key={promotion.id} className="hover:bg-gray-50/70">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={imageUrl}
                            alt={promotion.title}
                            className="h-14 w-20 rounded-lg border border-gray-200 object-cover"
                          />
                          <div>
                            <p className="font-medium text-gray-900">
                              {promotion.title}
                            </p>
                            <p className="mt-1 max-w-xs truncate text-xs text-gray-500">
                              {promotion.destination_url}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle}`}>
                          {statusLabel}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {formatDate(promotion.starts_at)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {formatDate(promotion.ends_at)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {promotion.sort_order}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          href={`/admin/promotions/${promotion.id}`}
                          className="text-sm font-semibold text-gray-800 hover:underline"
                        >
                          Edit →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
