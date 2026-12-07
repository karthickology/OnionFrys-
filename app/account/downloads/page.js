
import Link from "next/link";
import { redirect } from "next/navigation";
import { createDigitalServerClient } from "@/lib/digital/supabase";

export default async function AccountDownloadsPage() {
  const supabase = await createDigitalServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: grants, error } = await supabase
    .from("digital_download_grants")
    .select(`
      id,
      status,
      download_count,
      download_limit,
      expires_at,
      granted_at,
      digital_products (
        title,
        slug,
        cover_image_url
      )
    `)
    .eq("user_id", user.id)
    .order("granted_at", { ascending: false });

  if (error) {
    return (
      <main className="digital-container digital-section">
        <h1>Your downloads</h1>
        <p>We couldn't load your downloads. Please try again.</p>
      </main>
    );
  }

  return (
    <main className="digital-container digital-section">
      <span className="digital-eyebrow">YOUR ACCOUNT</span>
      <h1 className="digital-page-title">Your downloads</h1>

      {!grants?.length ? (
        <div className="digital-empty">
          <h2>No downloads yet</h2>
          <p>Your purchased digital products will appear here.</p>
          <Link href="/digital/products">Explore digital products</Link>
        </div>
      ) : (
        <div className="digital-download-list">
          {grants.map((grant) => (
            <article className="digital-download-item" key={grant.id}>
              <div>
                <h3>{grant.digital_products?.title || "Digital product"}</h3>

                <p>
                  Status: {grant.status}
                </p>

                <p>
                  Downloads: {grant.download_count}
                  {grant.download_limit === null
                    ? " / Unlimited"
                    : ` / ${grant.download_limit}`}
                </p>

                {grant.expires_at && (
                  <p>
                    Expires: {new Date(grant.expires_at).toLocaleDateString()}
                  </p>
                )}
              </div>

              {grant.status === "active" ? (
                <a
                  className="digital-button"
                  href={`/api/digital/download/${grant.id}`}
                >
                  Download
                </a>
              ) : (
                <span className="digital-download-status">
                  {grant.status === "pending"
                    ? "Awaiting approval"
                    : "Unavailable"}
                </span>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
