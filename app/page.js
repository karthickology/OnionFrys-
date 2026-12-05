
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCatalogue } from "@/lib/catalog";
import HomePromotions from "@/components/home-promotions";
import HomeProducts from "@/components/home-products";
import SiteFooter from "@/components/site-footer";
import "./homepage.css";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = await createClient();

  let user = null;
  let promotions = [];

  if (supabase) {
    const { data } = await supabase.auth.getUser();
    user = data?.user ?? null;

    const now = new Date().toISOString();

    const { data: promotionData, error } = await supabase
      .from("promotions")
      .select("id, title, image_path, destination_url, button_label")
      .eq("status", "published")
      .or(`starts_at.is.null,starts_at.lte.${now}`)
      .or(`ends_at.is.null,ends_at.gt.${now}`)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (!error && promotionData) {
      promotions = promotionData.map((promotion) => ({
        ...promotion,
        image_url: supabase.storage
          .from("promotion-images")
          .getPublicUrl(promotion.image_path).data.publicUrl,
      }));
    }
  }

  const { products, categories } = await getCatalogue({
    page: 1,
    pageSize: 6,
    sort: "featured",
  });

  return (
    <main className="site-shell home-storefront">
      <header className="topbar">
        <Link className="brand" href="/">
          onion<span>frys</span>.
        </Link>

        <nav className="nav">
          <Link href="/products">Shop</Link>
          <Link href="/cart">Cart</Link>

          {user ? (
            <Link href="/account">My account</Link>
          ) : (
            <Link href="/login">Sign in</Link>
          )}

          {user ? (
            <Link className="nav-cta" href="/account">
              Account
            </Link>
          ) : (
            <Link className="nav-cta" href="/register">
              Create account
            </Link>
          )}
        </nav>
      </header>

      <div className="home-container">
        <HomePromotions promotions={promotions} />

        <HomeProducts
          products={products}
          categories={categories}
        />

        <SiteFooter />
      </div>
    </main>
  );
}
