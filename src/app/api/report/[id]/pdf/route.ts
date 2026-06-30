import { renderToBuffer } from "@react-pdf/renderer";
import { getReport } from "@/lib/kv";
import { ReportPdf } from "@/lib/pdf/ReportPdf";

export const runtime = "nodejs";

function formatScannedAt(iso: string): string {
  return new Intl.DateTimeFormat("pl-PL", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/Warsaw",
  }).format(new Date(iso));
}

function safeFilename(url: string): string {
  const host = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return host.replace(/[^a-z0-9.-]/gi, "_") || "raport";
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) {
    return new Response("Nie znaleziono raportu.", { status: 404 });
  }

  const buffer = await renderToBuffer(
    ReportPdf({ report, scannedAtLabel: formatScannedAt(report.scannedAt) }),
  );

  return new Response(new Uint8Array(buffer), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="sklepcheck-${safeFilename(report.url)}.pdf"`,
      "cache-control": "private, max-age=86400",
    },
  });
}
