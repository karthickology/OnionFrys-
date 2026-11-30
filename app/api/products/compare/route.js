
import { NextResponse } from "next/server";
import { getCatalogue } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { products } = await getCatalogue();

    return NextResponse.json({ products });
  } catch (error) {
    console.error("Compare products API error:", error);

    return NextResponse.json(
      { error: "Unable to load products." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const productIds = body?.productIds;

    if (!Array.isArray(productIds)) {
      return NextResponse.json(
        { error: "Invalid product selection." },
        { status: 400 }
      );
    }

    const uniqueIds = [...new Set(productIds)];

    if (
      uniqueIds.length < 1 ||
      uniqueIds.length > 3 ||
      uniqueIds.some(
        (id) => typeof id !== "string" || id.length > 100
      )
    ) {
      return NextResponse.json(
        { error: "Select between 1 and 3 valid products." },
        { status: 400 }
      );
    }

    const { products } = await getCatalogue();

    const productMap = new Map(
      products.map((product) => [product.id, product])
    );

    const selectedProducts = uniqueIds
      .map((id) => productMap.get(id))
      .filter(Boolean);

    return NextResponse.json({
      products: selectedProducts,
    });
  } catch (error) {
    console.error("Compare selection API error:", error);

    return NextResponse.json(
      { error: "Unable to compare products." },
      { status: 500 }
    );
  }
}
