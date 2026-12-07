
import { NextResponse } from "next/server";
import { createDigitalServerClient } from "@/lib/digital/supabase";

export async function GET(request, { params }) {
  const { slug } = await params;

  const supabase = await createDigitalServerClient();

  const { data: product, error } = await supabase
    .from("digital_products")
    .select("id, product_type, seller_url, affiliate_url, status")
    .eq("slug", slug)
    .eq("status", "published")
    .eq("product_type", "external")
    .maybeSingle();

  if (error || !product) {
    return NextResponse.json(
      { error: "Product not found." },
      { status: 404 }
    );
  }

  const destination = product.affiliate_url || product.seller_url;

  let parsedUrl;

  try {
    parsedUrl = new URL(destination);
  } catch {
    return NextResponse.json(
      { error: "Seller link is invalid." },
      { status: 400 }
    );
  }

  if (!["https:", "http:"].includes(parsedUrl.protocol)) {
    return NextResponse.json(
      { error: "Seller link is invalid." },
      { status: 400 }
    );
  }

  await supabase.from("digital_external_clicks").insert({
    product_id: product.id,
    referrer: request.headers.get("referer"),
    user_agent: request.headers.get("user-agent"),
  });

  return NextResponse.redirect(parsedUrl.toString());
}
