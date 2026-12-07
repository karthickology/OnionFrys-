
import { NextResponse } from "next/server";
import { requireDigitalAdmin } from "@/lib/digital/admin";

export async function GET() {
  const auth = await requireDigitalAdmin();

  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.message },
      { status: auth.status }
    );
  }

  const { data, error } = await auth.supabase
    .from("digital_products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ products: data || [] });
}

export async function POST(request) {
  const auth = await requireDigitalAdmin();

  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.message },
      { status: auth.status }
    );
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request data." },
      { status: 400 }
    );
  }

  const title = String(body.title || "").trim();
  const slug = String(body.slug || "").trim().toLowerCase();
  const productType = body.product_type;

  if (!title || !slug) {
    return NextResponse.json(
      { error: "Product title and slug are required." },
      { status: 400 }
    );
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return NextResponse.json(
      { error: "Use lowercase letters, numbers and hyphens in the slug." },
      { status: 400 }
    );
  }

  if (!["digital", "external"].includes(productType)) {
    return NextResponse.json(
      { error: "Invalid product type." },
      { status: 400 }
    );
  }

  const price = Number(body.price || 0);

  if (!Number.isFinite(price) || price < 0) {
    return NextResponse.json(
      { error: "Enter a valid price." },
      { status: 400 }
    );
  }

  if (productType === "external") {
    const destination = body.affiliate_url || body.seller_url;

    try {
      const url = new URL(destination);

      if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("Invalid protocol");
      }
    } catch {
      return NextResponse.json(
        { error: "External products require a valid seller or affiliate URL." },
        { status: 400 }
      );
    }
  }

  const payload = {
    title,
    slug,
    product_type: productType,
    subtitle: body.subtitle || null,
    summary: body.summary || null,
    description: body.description || null,
    price,
    compare_at_price: body.compare_at_price
      ? Number(body.compare_at_price)
      : null,
    currency: body.currency || "AED",
    licence: body.licence || null,
    seller_name: body.seller_name || null,
    seller_url: body.seller_url || null,
    affiliate_url: body.affiliate_url || null,
    features: Array.isArray(body.features) ? body.features : [],
    requirements: Array.isArray(body.requirements)
      ? body.requirements
      : [],
    faqs: Array.isArray(body.faqs) ? body.faqs : [],
    status: body.status || "draft",
  };

  const { data, error } = await auth.supabase
    .from("digital_products")
    .insert(payload)
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400 }
    );
  }

  return NextResponse.json({ product: data }, { status: 201 });
}
