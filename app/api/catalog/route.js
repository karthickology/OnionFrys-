
import { getCatalogue } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const result = await getCatalogue({
      page: Number(searchParams.get("page") || 1),
      pageSize: 24,
      category: searchParams.get("category") || "",
      search: searchParams.get("search") || "",
      sort: searchParams.get("sort") || "featured",
    });

    return Response.json(result);
  } catch (error) {
    return Response.json(
      { error: error.message || "Unable to load products." },
      { status: 500 }
    );
  }
}
