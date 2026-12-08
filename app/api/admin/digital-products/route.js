
import { NextResponse } from "next/server";
import { requireDigitalAdmin } from "@/lib/digital/admin";

function validateProduct(body) {
  const title = String(body.title || "").trim();
  const slug = String(body.slug || "").trim().toLowerCase();
  const productType = body.product_type;
  const status = body.status || "draft";
  const price = Number(body.price);

  if (!title || !slug) {
    return { error: "Product title and slug are required." };
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return {
      error: "Use a valid URL slug with lowercase letters, numbers and hyphens.",
    };
  }

  if (!["digital", "external"].includes(productType)) {
    return { error: "Invalid product type." };
  }

  if (!["draft", "published", "archived"].includes(status)) {
    return { error: "Invalid product status." };
  }

  if (!Number.isFinite(price) || price < 0) {
    return { error: "Enter a valid product price." };
  }

  if (
    productType === "external" &&
    !isValidUrl(body.affiliate_url || body.seller_url)
  ) {
    return { error: "A valid seller or affiliate URL is required." };
  }

  if (body.seller_url && !isValidUrl(body.seller_url)) {
    return { error: "Enter a valid seller URL." };
  }

  if (body.affiliate_url && !isValidUrl(body.affiliate_url)) {
    return { error: "Enter a valid affiliate URL." };
  }

  const comparePrice =
    body.compare_at_price === "" ||
    body.compare_at_price === null ||
    body.compare_at_price === undefined
      ? null
      : Number(body.compare_at_price);

  if (
    comparePrice !== null &&
    (!Number.isFinite(comparePrice) || comparePrice < 0)
  ) {
    return { error: "Enter a valid comparison price." };
  }

  const gallery = Array.isArray(body.gallery) ? body.gallery : [];

  if (
    gallery.some(
      (image) =>
        typeof image !== "string" &&
        (!image || typeof image.url !== "string")
    )
  ) {
    return { error: "One or more gallery images are invalid." };
  }

  return {
    data: {
      title,
      slug,
      product_type: productType,
      subtitle: body.subtitle || null,
      summary: body.summary || null,
      description: body.description || null,
      cover_image_url: body.cover_image_url || null,
      gallery,
      price,
      compare_at_price: comparePrice,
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
      status,
    },
  };
}

function isValidUrl(value) {
  if (!value) return false;

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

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

  return NextResponse.json({ products: data });
}

export async function POST(request) {
  const auth = await requireDigitalAdmin();

  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.message },
      { status: auth.status }
    );
  }

  const body = await request.json();
  const validation = validateProduct(body);

  if (validation.error) {
    return NextResponse.json(
      { error: validation.error },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("digital_products")
    .insert(validation.data)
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

export async function PATCH(request) {
  const auth = await requireDigitalAdmin();

  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.message },
      { status: auth.status }
    );
  }

  const body = await request.json();

  if (!body.id) {
    return NextResponse.json(
      { error: "Product ID is required." },
      { status: 400 }
    );
  }

  const validation = validateProduct(body);

  if (validation.error) {
    return NextResponse.json(
      { error: validation.error },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("digital_products")
    .update(validation.data)
    .eq("id", body.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400 }
    );
  }

  return NextResponse.json({ product: data });
}
