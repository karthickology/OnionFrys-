
import { NextResponse } from "next/server";
import { getDigitalDownloadUrl } from "@/lib/digital/downloads";

export async function GET(request, { params }) {
  const { grantId } = await params;

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(grantId)) {
    return NextResponse.json(
      { error: "Invalid download request." },
      { status: 400 }
    );
  }

  const result = await getDigitalDownloadUrl(grantId);

  if (result.error) {
    return NextResponse.json(
      { error: result.error },
      { status: 403 }
    );
  }

  return NextResponse.redirect(result.url);
}
