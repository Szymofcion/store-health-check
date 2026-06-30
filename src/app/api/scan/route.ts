import { NextResponse } from "next/server";
import { z } from "zod";
import { normalizeUrl } from "@/lib/url";
import { buildReport } from "@/lib/report";
import { getReportIdForHost, indexHost, setReport } from "@/lib/kv";

// Slow scanners (PageSpeed) can take a while — give the route headroom.
export const maxDuration = 60;

const ScanRequest = z.object({
  url: z.string().min(1, "Podaj adres sklepu."),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Nieprawidłowe żądanie." }, { status: 400 });
  }

  const parsed = ScanRequest.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Podaj adres sklepu." },
      { status: 400 },
    );
  }

  const normalized = normalizeUrl(parsed.data.url);
  if (!normalized) {
    return NextResponse.json(
      { error: "To nie wygląda na poprawny adres sklepu." },
      { status: 400 },
    );
  }

  // Cache: reuse a recent report for the same host (24h window).
  const cachedId = await getReportIdForHost(normalized.host);
  if (cachedId) {
    return NextResponse.json({ id: cachedId, cached: true });
  }

  const report = await buildReport(normalized.url);
  await setReport(report.id, report);
  await indexHost(normalized.host, report.id);

  return NextResponse.json({ id: report.id });
}
