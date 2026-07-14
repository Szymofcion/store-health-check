import { NextResponse } from "next/server";
import { getReport } from "@/lib/kv";

// Report as JSON — what React Query fetches on the client.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const report = await getReport(id);

  if (!report) {
    return NextResponse.json(
      { error: "Nie znaleziono raportu. Mógł wygasnąć — przeskanuj sklep ponownie." },
      { status: 404 },
    );
  }

  return NextResponse.json(report);
}
