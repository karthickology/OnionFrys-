
import { NextResponse } from "next/server";
import { getCatalogue } from "@/lib/catalog";

export const dynamic = "force-dynamic";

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

    if (uniqueIds.length < 1 || uniqueIds.length > 3) {
      return NextResponse.json(
        { error: "Select between 1 and 3 products." },
        { status: 400 }
      );
    }

    if (
      uniqueIds.some(
        (id) => typeof id !== "string" || id.length > 100
      )
    ) {
      return NextResponse.json(
        { error: "Invalid product ID." },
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
    console.error("Product comparison API error:", error);

    return NextResponse.json(
      { error: "Unable to load product comparison." },
      { status: 500 }
    );
  }
}
